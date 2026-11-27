const { PrismaClient } = require('@prisma/client');
const bcrypt = require('bcryptjs');

const prisma = new PrismaClient();

async function main() {
  console.log('Clearing existing database...');
  await prisma.parentRemark.deleteMany();
  await prisma.feeStatus.deleteMany();
  await prisma.notification.deleteMany();
  await prisma.result.deleteMany();
  await prisma.exam.deleteMany();
  await prisma.announcement.deleteMany();
  await prisma.quizSubmission.deleteMany();
  await prisma.quiz.deleteMany();
  await prisma.studyMaterial.deleteMany();
  await prisma.attendance.deleteMany();
  await prisma.timetable.deleteMany();
  await prisma.subject.deleteMany();
  await prisma.student.deleteMany();
  await prisma.parent.deleteMany();
  await prisma.faculty.deleteMany();
  await prisma.course.deleteMany();
  await prisma.semester.deleteMany();
  await prisma.department.deleteMany();
  await prisma.user.deleteMany();

  console.log('Seeding initial data...');

  // 1. Create Semesters
  const sem1 = await prisma.semester.create({
    data: { number: 1, name: 'Semester 1' },
  });
  const sem2 = await prisma.semester.create({
    data: { number: 2, name: 'Semester 2' },
  });
  console.log('Semesters created.');

  // 2. Create Departments
  const csDept = await prisma.department.create({
    data: { name: 'Computer Science & Engineering', code: 'CS' },
  });
  const eeDept = await prisma.department.create({
    data: { name: 'Electrical Engineering', code: 'EE' },
  });
  console.log('Departments created.');

  // 3. Create Courses
  const csCourse = await prisma.course.create({
    data: { name: 'B.Tech Computer Science', code: 'BTECH-CS', departmentId: csDept.id },
  });
  const eeCourse = await prisma.course.create({
    data: { name: 'B.Tech Electrical Engineering', code: 'BTECH-EE', departmentId: eeDept.id },
  });
  console.log('Courses created.');

  // 4. Create Subjects (without faculty first)
  const cs101 = await prisma.subject.create({
    data: { name: 'Introduction to Programming', code: 'CS101', credits: 4, courseId: csCourse.id, semesterId: sem1.id },
  });
  const cs102 = await prisma.subject.create({
    data: { name: 'Data Structures & Algorithms', code: 'CS102', credits: 4, courseId: csCourse.id, semesterId: sem1.id },
  });
  const ee101 = await prisma.subject.create({
    data: { name: 'Basic Electrical Engineering', code: 'EE101', credits: 4, courseId: eeCourse.id, semesterId: sem1.id },
  });
  const ee102 = await prisma.subject.create({
    data: { name: 'Network Analysis', code: 'EE102', credits: 4, courseId: eeCourse.id, semesterId: sem1.id },
  });
  console.log('Subjects created.');

  // Hash password helper
  const hashPassword = async (pass) => {
    return await bcrypt.hash(pass, 10);
  };

  // 5. Create Users
  // Super Admin (Executive Chancellor / System Overseer)
  const superAdminPassword = await hashPassword('superadmin123');
  const superAdminUser = await prisma.user.create({
    data: {
      email: 'superadmin@college.com',
      password: superAdminPassword,
      name: 'Dr. Vikramaditya Singhania',
      role: 'SUPER_ADMIN',
    },
  });

  // Regular Admin
  const adminPassword = await hashPassword('admin123');
  const adminUser = await prisma.user.create({
    data: {
      email: 'admin@college.com',
      password: adminPassword,
      name: 'Rajesh Sharma',
      role: 'ADMIN',
    },
  });

  // Faculty Members
  const facultyPassword = await hashPassword('faculty123');
  const f1User = await prisma.user.create({
    data: {
      email: 'faculty1@college.com',
      password: facultyPassword,
      name: 'Dr. Ramesh Verma',
      role: 'FACULTY',
    },
  });
  const f1Profile = await prisma.faculty.create({
    data: {
      userId: f1User.id,
      departmentId: csDept.id,
      phone: '9876543210',
    },
  });

  const f2User = await prisma.user.create({
    data: {
      email: 'faculty2@college.com',
      password: facultyPassword,
      name: 'Prof. Sunita Rao',
      role: 'FACULTY',
    },
  });
  const f2Profile = await prisma.faculty.create({
    data: {
      userId: f2User.id,
      departmentId: eeDept.id,
      phone: '9876543211',
    },
  });

  // Assign faculty to subjects
  await prisma.subject.update({
    where: { id: cs101.id },
    data: { facultyId: f1Profile.id },
  });
  await prisma.subject.update({
    where: { id: cs102.id },
    data: { facultyId: f1Profile.id },
  });
  await prisma.subject.update({
    where: { id: ee101.id },
    data: { facultyId: f2Profile.id },
  });
  await prisma.subject.update({
    where: { id: ee102.id },
    data: { facultyId: f2Profile.id },
  });

  // Parents
  const parentPassword = await hashPassword('parent123');
  const p1User = await prisma.user.create({
    data: {
      email: 'parent1@college.com',
      password: parentPassword,
      name: 'Suresh Gupta',
      role: 'PARENT',
    },
  });
  const p1Profile = await prisma.parent.create({
    data: {
      userId: p1User.id,
      phone: '9876500001',
      occupation: 'Senior Software Director',
      address: 'A-42 Green Park, New Delhi',
    },
  });

  const p2User = await prisma.user.create({
    data: {
      email: 'parent2@college.com',
      password: parentPassword,
      name: 'Kavita Iyer',
      role: 'PARENT',
    },
  });
  const p2Profile = await prisma.parent.create({
    data: {
      userId: p2User.id,
      phone: '9876500002',
      occupation: 'Lead Architect',
      address: 'B-12 Lakeview Residency, Bangalore',
    },
  });

  // Students (Linked to Parents)
  const studentPassword = await hashPassword('student123');
  const s1User = await prisma.user.create({
    data: {
      email: 'student1@college.com',
      password: studentPassword,
      name: 'Aarav Gupta',
      role: 'STUDENT',
    },
  });
  const s1Profile = await prisma.student.create({
    data: {
      userId: s1User.id,
      rollNumber: 'CS202601',
      phone: '9998887771',
      section: 'A',
      departmentId: csDept.id,
      courseId: csCourse.id,
      semesterId: sem1.id,
      parentId: p1Profile.id,
    },
  });

  const s2User = await prisma.user.create({
    data: {
      email: 'student2@college.com',
      password: studentPassword,
      name: 'Ananya Iyer',
      role: 'STUDENT',
    },
  });
  const s2Profile = await prisma.student.create({
    data: {
      userId: s2User.id,
      rollNumber: 'EE202601',
      phone: '9998887772',
      section: 'A',
      departmentId: eeDept.id,
      courseId: eeCourse.id,
      semesterId: sem1.id,
      parentId: p2Profile.id,
    },
  });
  console.log('Users (Super Admin, Admin, Faculty, Parents, Students) and Profiles created.');

  // 6. Create Attendance records (Aarav has 85% attendance, Ananya has 68% attendance to test low attendance alert for parents)
  const today = new Date().toISOString().split('T')[0];
  await prisma.attendance.createMany({
    data: [
      { date: '2026-11-20', status: 'PRESENT', studentId: s1Profile.id, subjectId: cs101.id, markedById: f1Profile.id },
      { date: '2026-11-21', status: 'PRESENT', studentId: s1Profile.id, subjectId: cs101.id, markedById: f1Profile.id },
      { date: '2026-11-22', status: 'PRESENT', studentId: s1Profile.id, subjectId: cs102.id, markedById: f1Profile.id },
      { date: '2026-11-23', status: 'PRESENT', studentId: s1Profile.id, subjectId: cs102.id, markedById: f1Profile.id },
      { date: '2026-11-24', status: 'ABSENT', studentId: s1Profile.id, subjectId: cs101.id, markedById: f1Profile.id },
      { date: '2026-11-25', status: 'PRESENT', studentId: s1Profile.id, subjectId: cs101.id, markedById: f1Profile.id },
      // Ananya
      { date: '2026-11-20', status: 'ABSENT', studentId: s2Profile.id, subjectId: ee101.id, markedById: f2Profile.id },
      { date: '2026-11-21', status: 'PRESENT', studentId: s2Profile.id, subjectId: ee101.id, markedById: f2Profile.id },
      { date: '2026-11-22', status: 'ABSENT', studentId: s2Profile.id, subjectId: ee102.id, markedById: f2Profile.id },
      { date: '2026-11-23', status: 'PRESENT', studentId: s2Profile.id, subjectId: ee102.id, markedById: f2Profile.id },
      { date: '2026-11-24', status: 'ABSENT', studentId: s2Profile.id, subjectId: ee101.id, markedById: f2Profile.id },
    ],
  });
  console.log('Attendance seeded.');

  // 7. Create Timetables
  await prisma.timetable.createMany({
    data: [
      {
        dayOfWeek: 'Monday',
        startTime: '09:00',
        endTime: '09:50',
        room: 'Room 101',
        section: 'A',
        subjectId: cs101.id,
        semesterId: sem1.id,
      },
      {
        dayOfWeek: 'Monday',
        startTime: '10:00',
        endTime: '10:50',
        room: 'Room 101',
        section: 'A',
        subjectId: cs102.id,
        semesterId: sem1.id,
      },
      {
        dayOfWeek: 'Wednesday',
        startTime: '09:00',
        endTime: '09:50',
        room: 'Room 101',
        section: 'A',
        subjectId: cs101.id,
        semesterId: sem1.id,
      },
      {
        dayOfWeek: 'Friday',
        startTime: '11:00',
        endTime: '11:50',
        room: 'Room 102',
        section: 'A',
        subjectId: cs102.id,
        semesterId: sem1.id,
      },
      {
        dayOfWeek: 'Tuesday',
        startTime: '09:00',
        endTime: '09:50',
        room: 'Room 201',
        section: 'A',
        subjectId: ee101.id,
        semesterId: sem1.id,
      },
      {
        dayOfWeek: 'Thursday',
        startTime: '10:00',
        endTime: '10:50',
        room: 'Room 201',
        section: 'A',
        subjectId: ee102.id,
        semesterId: sem1.id,
      },
    ],
  });
  console.log('Timetable created.');

  // 8. Create Announcements
  await prisma.announcement.createMany({
    data: [
      {
        title: 'Executive Welcome from the Chancellor',
        content: 'Welcome to the upgraded Campus Management System with dedicated Parents Portal and Super Admin security framework.',
        category: 'GENERAL',
        createdById: superAdminUser.id,
      },
      {
        title: 'Midterm Examination Schedule Released',
        content: 'The Midterm examinations are scheduled to start from July 10, 2026. Parents can view the subject-wise timetable and admit slip in the Parents Portal.',
        category: 'GENERAL',
        createdById: adminUser.id,
      },
      {
        title: 'Parent-Teacher Meeting (PTM) Notice',
        content: 'The Semester 1 PTM will be held on the upcoming Saturday. Parents are invited to discuss academic progress directly with subject faculty.',
        category: 'PARENT',
        createdById: adminUser.id,
      },
      {
        title: 'Hands-on Python Workshop',
        content: 'The CS Department is organizing a 2-day hands-on Python Workshop. Register before June 30.',
        category: 'DEPARTMENT',
        departmentId: csDept.id,
        createdById: adminUser.id,
      },
    ],
  });
  console.log('Announcements created.');

  // 9. Create Exams
  const csExam = await prisma.exam.create({
    data: {
      title: 'CS101 Midterm Examination',
      date: '2026-07-10',
      time: '10:00 AM',
      room: 'Exam Hall 1',
      subjectId: cs101.id,
      semesterId: sem1.id,
    },
  });

  const eeExam = await prisma.exam.create({
    data: {
      title: 'EE101 Midterm Examination',
      date: '2026-07-11',
      time: '10:00 AM',
      room: 'Exam Hall 2',
      subjectId: ee101.id,
      semesterId: sem1.id,
    },
  });
  console.log('Exams created.');

  // 10. Create Results
  await prisma.result.createMany({
    data: [
      {
        studentId: s1Profile.id,
        subjectId: cs101.id,
        examId: csExam.id,
        marks: 88,
        maxMarks: 100,
        grade: 'A',
        remarks: 'Excellent performance in Programming fundamentals.',
      },
      {
        studentId: s1Profile.id,
        subjectId: cs102.id,
        marks: 92,
        maxMarks: 100,
        grade: 'A+',
        remarks: 'Outstanding logical reasoning & algorithm design.',
      },
      {
        studentId: s2Profile.id,
        subjectId: ee101.id,
        examId: eeExam.id,
        marks: 74,
        maxMarks: 100,
        grade: 'B',
        remarks: 'Good understanding; can improve circuit analysis problem-solving.',
      },
      {
        studentId: s2Profile.id,
        subjectId: ee102.id,
        marks: 79,
        maxMarks: 100,
        grade: 'B+',
        remarks: 'Satisfactory performance in network theorems.',
      },
    ],
  });
  console.log('Results created.');

  // 11. Create Fee Status records
  await prisma.feeStatus.createMany({
    data: [
      {
        title: 'Semester 1 Tuition & Academic Fee',
        amount: 45000,
        dueDate: '2026-06-30',
        status: 'PAID',
        paymentDate: '2026-06-15',
        transactionId: 'TXN984210543',
        remarks: 'Paid via NetBanking by Parent',
        studentId: s1Profile.id,
      },
      {
        title: 'Semester 2 Tuition & Exam Fee',
        amount: 48000,
        dueDate: '2026-11-30',
        status: 'PENDING',
        remarks: 'Upcoming installment due',
        studentId: s1Profile.id,
      },
      {
        title: 'Semester 1 Tuition & Lab Fee',
        amount: 45000,
        dueDate: '2026-06-15',
        status: 'OVERDUE',
        remarks: 'Late payment alert generated - parent notification sent',
        studentId: s2Profile.id,
      },
    ],
  });
  console.log('Fee Status records created.');

  // 12. Create Parent Remarks
  await prisma.parentRemark.create({
    data: {
      parentId: p1Profile.id,
      studentId: s1Profile.id,
      facultyId: f1Profile.id,
      subject: 'Inquiry regarding Practical Labs',
      message: 'Hello Dr. Ramesh, could you please provide details about upcoming practical exam dates for Aarav?',
      status: 'ACKNOWLEDGED',
    },
  });

  // 13. Create Notifications
  await prisma.notification.createMany({
    data: [
      {
        title: 'Welcome Super Admin!',
        message: 'Executive system access active with high-level audit & privilege controls.',
        userId: superAdminUser.id,
      },
      {
        title: 'Welcome!',
        message: 'Welcome to your administrative dashboard, Rajesh Sharma.',
        userId: adminUser.id,
      },
      {
        title: 'Welcome Parent!',
        message: 'Welcome to the Parents Portal, Mr. Suresh Gupta. You can now monitor Aarav’s attendance, results, and fee dues.',
        userId: p1User.id,
      },
      {
        title: 'Welcome!',
        message: 'Welcome to your student portal, Aarav.',
        userId: s1User.id,
      },
      {
        title: 'Welcome!',
        message: 'Welcome to your student portal, Ananya.',
        userId: s2User.id,
      },
    ],
  });
  console.log('Notifications created.');

  console.log('Database seeding completed successfully!');
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
