const express = require('express');
const { PrismaClient } = require('@prisma/client');
const { authenticateJWT, requireRole } = require('../middleware/auth');

const router = express.Router();
const prisma = new PrismaClient();

// Apply Parent Role Check (also allow SUPER_ADMIN for auditing)
router.use(authenticateJWT);
router.use(requireRole(['PARENT', 'SUPER_ADMIN', 'ADMIN']));

// Helper: Ensure student is linked to parent (or caller is admin)
async function verifyChildAccess(parentId, studentId, userRole) {
  if (userRole === 'SUPER_ADMIN' || userRole === 'ADMIN') {
    return await prisma.student.findUnique({
      where: { id: studentId },
      include: {
        user: { select: { id: true, name: true, email: true } },
        department: true,
        course: true,
        semester: true,
      },
    });
  }

  const student = await prisma.student.findFirst({
    where: {
      id: studentId,
      parentId: parentId,
    },
    include: {
      user: { select: { id: true, name: true, email: true } },
      department: true,
      course: true,
      semester: true,
    },
  });

  return student;
}

// 1. Get All Linked Children
router.get('/children', async (req, res) => {
  const parentId = req.user.profileId;
  const isElevated = req.user.role === 'SUPER_ADMIN' || req.user.role === 'ADMIN';

  try {
    let students;
    if (isElevated && !parentId) {
      // Return first 5 students for admin testing view if no parent profile
      students = await prisma.student.findMany({
        take: 5,
        include: {
          user: { select: { id: true, name: true, email: true } },
          department: true,
          course: true,
          semester: true,
        },
      });
    } else {
      students = await prisma.student.findMany({
        where: { parentId },
        include: {
          user: { select: { id: true, name: true, email: true } },
          department: true,
          course: true,
          semester: true,
        },
      });
    }

    res.json(students);
  } catch (error) {
    console.error('Fetch children error:', error);
    res.status(500).json({ error: 'Failed to fetch linked students' });
  }
});

// 2. Child Academic & Attendance Overview
router.get('/child/:studentId/overview', async (req, res) => {
  const { studentId } = req.params;
  const parentId = req.user.profileId;

  try {
    const student = await verifyChildAccess(parentId, studentId, req.user.role);
    if (!student) {
      return res.status(403).json({ error: 'Unauthorized: Student is not linked to this parent account' });
    }

    // Attendance Calculation
    const attendances = await prisma.attendance.findMany({
      where: { studentId },
      include: { subject: true },
    });

    const totalClasses = attendances.length;
    const presentClasses = attendances.filter((a) => a.status === 'PRESENT').length;
    const attendancePercentage = totalClasses > 0 ? Math.round((presentClasses / totalClasses) * 100) : 100;
    const isAttendanceLow = attendancePercentage < 75;

    // Results / GPA summary
    const results = await prisma.result.findMany({
      where: { studentId },
      include: { subject: true },
    });

    let totalMarks = 0;
    let maxMarksTotal = 0;
    results.forEach((r) => {
      totalMarks += r.marks;
      maxMarksTotal += r.maxMarks;
    });
    const overallPercentage = maxMarksTotal > 0 ? Math.round((totalMarks / maxMarksTotal) * 100) : 0;

    // Fee Dues Summary
    const feeRecords = await prisma.feeStatus.findMany({
      where: { studentId },
    });
    const pendingFees = feeRecords
      .filter((f) => f.status === 'PENDING' || f.status === 'OVERDUE')
      .reduce((acc, f) => acc + f.amount, 0);

    // Today's Timetable
    const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
    const todayName = daysOfWeek[new Date().getDay()];

    const rawTodayClasses = await prisma.timetable.findMany({
      where: {
        semesterId: student.semesterId,
        dayOfWeek: todayName,
        subject: {
          courseId: student.courseId,
        },
      },
      include: {
        subject: {
          include: {
            faculty: {
              include: { user: { select: { name: true, email: true } } },
            },
          },
        },
      },
      orderBy: { startTime: 'asc' },
    });

    const todayClasses = rawTodayClasses.map((t) => ({
      ...t,
      faculty: t.subject?.faculty,
    }));

    res.json({
      student,
      attendance: {
        percentage: attendancePercentage,
        totalClasses,
        presentClasses,
        absentClasses: totalClasses - presentClasses,
        isAttendanceLow,
        warningMessage: isAttendanceLow
          ? `WARNING: Attendance is currently ${attendancePercentage}%, which is below the mandatory 75% threshold.`
          : null,
      },
      academics: {
        totalSubjectsEvaluated: results.length,
        overallPercentage,
        resultsPreview: results.slice(0, 4),
      },
      fees: {
        pendingAmount: pendingFees,
        hasPendingDues: pendingFees > 0,
      },
      todaySchedule: todayClasses,
    });
  } catch (error) {
    console.error('Child overview error:', error);
    res.status(500).json({ error: 'Failed to fetch child overview' });
  }
});

// 3. Child Detailed Attendance
router.get('/child/:studentId/attendance', async (req, res) => {
  const { studentId } = req.params;
  const parentId = req.user.profileId;

  try {
    const student = await verifyChildAccess(parentId, studentId, req.user.role);
    if (!student) {
      return res.status(403).json({ error: 'Unauthorized: Access to this student record is denied' });
    }

    const records = await prisma.attendance.findMany({
      where: { studentId },
      include: { subject: true },
      orderBy: { date: 'desc' },
    });

    // Subject-wise breakdown
    const subjectMap = {};
    let totalPresent = 0;

    records.forEach((r) => {
      const subId = r.subjectId;
      if (!subjectMap[subId]) {
        subjectMap[subId] = {
          subjectId: subId,
          subjectName: r.subject.name,
          subjectCode: r.subject.code,
          present: 0,
          total: 0,
        };
      }

      subjectMap[subId].total += 1;
      if (r.status === 'PRESENT') {
        subjectMap[subId].present += 1;
        totalPresent += 1;
      }
    });

    const subjectBreakdown = Object.values(subjectMap).map((s) => ({
      ...s,
      percentage: s.total > 0 ? Math.round((s.present / s.total) * 100) : 100,
      isLow: s.total > 0 && Math.round((s.present / s.total) * 100) < 75,
    }));

    const overallPercentage = records.length > 0 ? Math.round((totalPresent / records.length) * 100) : 100;

    res.json({
      overallPercentage,
      totalClasses: records.length,
      totalPresent,
      totalAbsent: records.length - totalPresent,
      isOverallLow: overallPercentage < 75,
      subjectBreakdown,
      records,
    });
  } catch (error) {
    console.error('Child attendance error:', error);
    res.status(500).json({ error: 'Failed to fetch attendance details' });
  }
});

// 4. Child Exam Results / Report Card
router.get('/child/:studentId/results', async (req, res) => {
  const { studentId } = req.params;
  const parentId = req.user.profileId;

  try {
    const student = await verifyChildAccess(parentId, studentId, req.user.role);
    if (!student) {
      return res.status(403).json({ error: 'Unauthorized: Access to this student record is denied' });
    }

    const results = await prisma.result.findMany({
      where: { studentId },
      include: {
        subject: true,
        exam: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    let totalMarks = 0;
    let totalMax = 0;
    results.forEach((r) => {
      totalMarks += r.marks;
      totalMax += r.maxMarks;
    });

    const aggregatePercentage = totalMax > 0 ? Math.round((totalMarks / totalMax) * 100) : 0;

    res.json({
      studentName: student.user.name,
      rollNumber: student.rollNumber,
      aggregatePercentage,
      totalSubjects: results.length,
      results,
    });
  } catch (error) {
    console.error('Child results error:', error);
    res.status(500).json({ error: 'Failed to fetch academic results' });
  }
});

// 5. Child Fee Details & Receipts
router.get('/child/:studentId/fees', async (req, res) => {
  const { studentId } = req.params;
  const parentId = req.user.profileId;

  try {
    const student = await verifyChildAccess(parentId, studentId, req.user.role);
    if (!student) {
      return res.status(403).json({ error: 'Unauthorized: Access to this student record is denied' });
    }

    const feeRecords = await prisma.feeStatus.findMany({
      where: { studentId },
      orderBy: { createdAt: 'desc' },
    });

    const totalPaid = feeRecords
      .filter((f) => f.status === 'PAID')
      .reduce((acc, f) => acc + f.amount, 0);

    const totalPending = feeRecords
      .filter((f) => f.status === 'PENDING')
      .reduce((acc, f) => acc + f.amount, 0);

    const totalOverdue = feeRecords
      .filter((f) => f.status === 'OVERDUE')
      .reduce((acc, f) => acc + f.amount, 0);

    res.json({
      feeRecords,
      summary: {
        totalPaid,
        totalPending,
        totalOverdue,
      },
    });
  } catch (error) {
    console.error('Child fee records error:', error);
    res.status(500).json({ error: 'Failed to fetch fee status records' });
  }
});

// 6. Child Weekly Timetable
router.get('/child/:studentId/timetable', async (req, res) => {
  const { studentId } = req.params;
  const parentId = req.user.profileId;

  try {
    const student = await verifyChildAccess(parentId, studentId, req.user.role);
    if (!student) {
      return res.status(403).json({ error: 'Unauthorized: Access to this student record is denied' });
    }

    const rawTimetable = await prisma.timetable.findMany({
      where: {
        semesterId: student.semesterId,
        subject: {
          courseId: student.courseId,
        },
      },
      include: {
        subject: {
          include: {
            faculty: {
              include: {
                user: { select: { name: true, email: true } },
              },
            },
          },
        },
      },
      orderBy: [{ dayOfWeek: 'asc' }, { startTime: 'asc' }],
    });

    const timetable = rawTimetable.map((t) => ({
      ...t,
      faculty: t.subject?.faculty,
    }));

    res.json(timetable);
  } catch (error) {
    console.error('Child timetable error:', error);
    res.status(500).json({ error: 'Failed to fetch timetable' });
  }
});

// 7. Child Faculty Directory (for contacting professors)
router.get('/child/:studentId/faculty', async (req, res) => {
  const { studentId } = req.params;
  const parentId = req.user.profileId;

  try {
    const student = await verifyChildAccess(parentId, studentId, req.user.role);
    if (!student) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    // Find subjects for student course and semester
    const subjects = await prisma.subject.findMany({
      where: {
        courseId: student.courseId,
        semesterId: student.semesterId,
      },
      include: {
        faculty: {
          include: {
            user: { select: { name: true, email: true } },
            department: true,
          },
        },
      },
    });

    const facultyList = [];
    const seenFaculty = new Set();

    subjects.forEach((sub) => {
      if (sub.faculty) {
        if (!seenFaculty.has(sub.faculty.id)) {
          seenFaculty.add(sub.faculty.id);
          facultyList.push({
            facultyId: sub.faculty.id,
            name: sub.faculty.user.name,
            email: sub.faculty.user.email,
            phone: sub.faculty.phone || 'Campus Extension: 104',
            department: sub.faculty.department?.name || '',
            subject: sub.name,
            subjectCode: sub.code,
          });
        }
      }
    });

    res.json(facultyList);
  } catch (error) {
    console.error('Child faculty error:', error);
    res.status(500).json({ error: 'Failed to fetch faculty list' });
  }
});

// 8. Submit Inquiry / Note to Faculty (Parent Remark)
router.post('/child/:studentId/remarks', async (req, res) => {
  const { studentId } = req.params;
  const { subject, message, facultyId } = req.body;
  const parentId = req.user.profileId;

  if (!subject || !message) {
    return res.status(400).json({ error: 'Subject and message are required' });
  }

  try {
    const student = await verifyChildAccess(parentId, studentId, req.user.role);
    if (!student) {
      return res.status(403).json({ error: 'Unauthorized to send remark for this student' });
    }

    // If parentId isn't linked (e.g. testing with admin), fallback to student.parentId or first parent
    let resolvedParentId = parentId;
    if (!resolvedParentId) {
      resolvedParentId = student.parentId;
    }
    if (!resolvedParentId) {
      const parentRec = await prisma.parent.findFirst();
      if (parentRec) resolvedParentId = parentRec.id;
    }

    const remark = await prisma.parentRemark.create({
      data: {
        parentId: resolvedParentId,
        studentId,
        facultyId: facultyId || null,
        subject,
        message,
        status: 'PENDING',
      },
    });

    // Notify faculty if facultyId provided
    if (facultyId) {
      const faculty = await prisma.faculty.findUnique({
        where: { id: facultyId },
        select: { userId: true },
      });
      if (faculty) {
        await prisma.notification.create({
          data: {
            title: `Parent Note: ${subject}`,
            message: `Parent of ${student.user.name} sent an inquiry: "${message.substring(0, 80)}..."`,
            userId: faculty.userId,
          },
        });
      }
    }

    res.status(201).json(remark);
  } catch (error) {
    console.error('Create parent remark error:', error);
    res.status(500).json({ error: 'Failed to send inquiry note' });
  }
});

// 9. Fetch Inquiries / Remarks for this Child
router.get('/child/:studentId/remarks', async (req, res) => {
  const { studentId } = req.params;
  const parentId = req.user.profileId;

  try {
    const student = await verifyChildAccess(parentId, studentId, req.user.role);
    if (!student) {
      return res.status(403).json({ error: 'Unauthorized' });
    }

    const remarks = await prisma.parentRemark.findMany({
      where: { studentId },
      orderBy: { createdAt: 'desc' },
    });

    const facultyIds = [...new Set(remarks.map(r => r.facultyId).filter(Boolean))];
    const faculties = facultyIds.length > 0 ? await prisma.faculty.findMany({
      where: { id: { in: facultyIds } },
      include: { user: { select: { name: true, email: true } } },
    }) : [];
    const facultyMap = new Map(faculties.map(f => [f.id, f]));

    const enrichedRemarks = remarks.map(r => ({
      ...r,
      faculty: r.facultyId ? facultyMap.get(r.facultyId) || null : null,
    }));

    res.json(enrichedRemarks);
  } catch (error) {
    console.error('Fetch parent remarks error:', error);
    res.status(500).json({ error: 'Failed to fetch inquiry notes' });
  }
});

// 10. Announcements targeted for Parents / General
router.get('/announcements', async (req, res) => {
  try {
    const notices = await prisma.announcement.findMany({
      where: {
        targetRole: { in: ['ALL', 'GENERAL', 'PARENT', 'STUDENT'] },
      },
      orderBy: { createdAt: 'desc' },
      take: 20,
    });
    res.json(notices);
  } catch (error) {
    console.error('Fetch parent notices error:', error);
    res.status(500).json({ error: 'Failed to fetch announcements' });
  }
});

module.exports = router;
