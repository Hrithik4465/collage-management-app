import React, { useState, useEffect } from 'react';
import api from '../utils/api';
import {
  Users, UserCheck, Calendar, Clock, Award, AlertTriangle, AlertCircle, CheckCircle, 
  CreditCard, BookOpen, Send, Phone, Mail, MessageSquare, ChevronRight, Download, 
  Printer, ShieldAlert, Sparkles, RefreshCw, Bell, FileText, Check, ArrowRight,
  PanelLeftClose, PanelLeftOpen, Menu, Settings
} from 'lucide-react';
import SettingsView from './SettingsView';

export default function ParentPortal({ 
  parentProfile, 
  addNotification, 
  theme = 'light', 
  toggleTheme = () => {}, 
  user,
  activeTab: propActiveTab,
  setActiveTab: propSetActiveTab
}) {
  const [internalActiveTab, setInternalActiveTab] = useState('overview');
  const activeTab = propActiveTab !== undefined && propActiveTab !== '' ? propActiveTab : internalActiveTab;
  const setActiveTab = propSetActiveTab || setInternalActiveTab;
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileNavOpen, setIsMobileNavOpen] = useState(false);
  const [children, setChildren] = useState([]);
  const [selectedChildId, setSelectedChildId] = useState('');
  const [loading, setLoading] = useState(true);

  // Tab Data States
  const [overviewData, setOverviewData] = useState(null);
  const [attendanceData, setAttendanceData] = useState(null);
  const [resultsData, setResultsData] = useState(null);
  const [feesData, setFeesData] = useState(null);
  const [timetableData, setTimetableData] = useState([]);
  const [facultyList, setFacultyList] = useState([]);
  const [remarksList, setRemarksList] = useState([]);
  const [announcements, setAnnouncements] = useState([]);

  // Inquiry Remark Form
  const [remarkForm, setRemarkForm] = useState({
    subject: '',
    message: '',
    facultyId: '',
  });
  const [submittingRemark, setSubmittingRemark] = useState(false);

  // Initial Load: Fetch Children list
  useEffect(() => {
    fetchChildren();
    fetchAnnouncements();
  }, []);

  const fetchChildren = async () => {
    try {
      setLoading(true);
      const res = await api.get('/parent/children');
      setChildren(res.data);
      if (res.data.length > 0) {
        setSelectedChildId(res.data[0].id);
      }
    } catch (err) {
      console.error('Fetch children error:', err);
      addNotification('Error', 'Unable to fetch linked student accounts.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchAnnouncements = async () => {
    try {
      const res = await api.get('/parent/announcements');
      setAnnouncements(res.data);
    } catch (err) {
      console.error('Fetch announcements error:', err);
    }
  };

  // When selected child changes or tab changes, load data
  useEffect(() => {
    if (!selectedChildId) return;

    if (activeTab === 'overview') {
      fetchOverview();
    } else if (activeTab === 'attendance') {
      fetchAttendance();
    } else if (activeTab === 'results') {
      fetchResults();
    } else if (activeTab === 'fees') {
      fetchFees();
    } else if (activeTab === 'timetable') {
      fetchTimetable();
    } else if (activeTab === 'faculty_contact') {
      fetchFacultyAndRemarks();
    }
  }, [selectedChildId, activeTab]);

  const fetchOverview = async () => {
    try {
      const res = await api.get(`/parent/child/${selectedChildId}/overview`);
      setOverviewData(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchAttendance = async () => {
    try {
      const res = await api.get(`/parent/child/${selectedChildId}/attendance`);
      setAttendanceData(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchResults = async () => {
    try {
      const res = await api.get(`/parent/child/${selectedChildId}/results`);
      setResultsData(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchFees = async () => {
    try {
      const res = await api.get(`/parent/child/${selectedChildId}/fees`);
      setFeesData(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchTimetable = async () => {
    try {
      const res = await api.get(`/parent/child/${selectedChildId}/timetable`);
      setTimetableData(res.data);
    } catch (err) {
      console.error(err);
    }
  };

  const fetchFacultyAndRemarks = async () => {
    try {
      const [facRes, remRes] = await Promise.all([
        api.get(`/parent/child/${selectedChildId}/faculty`),
        api.get(`/parent/child/${selectedChildId}/remarks`),
      ]);
      setFacultyList(facRes.data);
      setRemarksList(remRes.data);
    } catch (err) {
      console.error(err);
    }
  };

  const handleSendRemark = async (e) => {
    e.preventDefault();
    if (!remarkForm.subject || !remarkForm.message) {
      addNotification('Validation', 'Please provide a subject and message.', 'warning');
      return;
    }

    try {
      setSubmittingRemark(true);
      await api.post(`/parent/child/${selectedChildId}/remarks`, remarkForm);
      addNotification('Inquiry Sent', 'Your note has been submitted to the faculty and administration.', 'success');
      setRemarkForm({ subject: '', message: '', facultyId: '' });
      fetchFacultyAndRemarks();
    } catch (err) {
      console.error('Send remark error:', err);
      addNotification('Error', err.response?.data?.error || 'Failed to submit inquiry note', 'error');
    } finally {
      setSubmittingRemark(false);
    }
  };

  const currentChild = children.find((c) => c.id === selectedChildId) || children[0];

  const tabs = [
    { id: 'overview', label: 'Child Overview', icon: Users },
    { id: 'attendance', label: 'Attendance Monitor', icon: UserCheck },
    { id: 'results', label: 'Exam Results & Grades', icon: Award },
    { id: 'fees', label: 'Fees & Receipts', icon: CreditCard },
    { id: 'timetable', label: 'Class Timetable', icon: Calendar },
    { id: 'faculty_contact', label: 'Faculty Inquiries', icon: MessageSquare },
    { id: 'notices', label: 'Campus Notices', icon: Bell },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  if (loading) {
    return (
      <div className="py-20 text-center space-y-4">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
        <p className="text-slate-500 font-semibold text-sm">Loading Parent Portal & Ward Records...</p>
      </div>
    );
  }

  if (children.length === 0) {
    return (
      <div className="max-w-2xl mx-auto py-16 text-center space-y-4 bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-8 shadow-sm">
        <div className="w-16 h-16 bg-amber-100 dark:bg-amber-950/60 text-amber-600 rounded-full flex items-center justify-center mx-auto text-2xl font-bold">
          <Users className="w-8 h-8" />
        </div>
        <h2 className="text-xl font-bold font-heading text-slate-800 dark:text-white">No Student Linked to this Account</h2>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto leading-relaxed">
          Your parent account is registered, but no student has been linked to your profile yet. Please provide your student's Roll Number to the college administrative office for verification.
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col lg:flex-row min-h-screen gap-6 items-start text-left relative w-full">
      {/* Mobile Nav Bar Toggle */}
      <div className="lg:hidden w-full bg-white dark:bg-slate-900 p-3 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex items-center justify-between">
        <button
          onClick={() => setIsMobileNavOpen(!isMobileNavOpen)}
          className="flex items-center space-x-2 text-slate-700 dark:text-slate-200 font-bold text-xs"
        >
          <Menu className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
          <span>Parent Navigation</span>
        </button>
        <span className="text-xs font-bold text-indigo-600 dark:text-indigo-400 font-mono">
          {tabs.find((t) => t.id === activeTab)?.label}
        </span>
      </div>

      {/* Collapsible Left Sidebar */}
      <aside
        className={`bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 shadow-sm transition-all duration-300 flex flex-col justify-between p-3 shrink-0 ${
          isMobileNavOpen ? 'block w-full' : 'hidden lg:flex'
        } ${isSidebarCollapsed ? 'lg:w-16' : 'lg:w-64'} sticky top-6 z-30`}
      >
        <div className="space-y-4">
          <div className="flex items-center justify-between px-2 py-1.5 border-b border-slate-100 dark:border-slate-800 pb-3">
            {!isSidebarCollapsed && (
              <div className="flex items-center space-x-2 text-slate-800 dark:text-slate-200">
                <Users className="w-5 h-5 text-indigo-600 dark:text-indigo-400" />
                <span className="text-xs font-extrabold uppercase tracking-wider font-heading">Parent Portal</span>
              </div>
            )}
            <button
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              className="p-1.5 text-slate-400 hover:text-slate-800 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all hidden lg:block mx-auto lg:mx-0"
              title={isSidebarCollapsed ? 'Expand Sidebar' : 'Collapse Sidebar'}
            >
              {isSidebarCollapsed ? <PanelLeftOpen className="w-5 h-5" /> : <PanelLeftClose className="w-5 h-5" />}
            </button>
          </div>

          {/* Active Ward Selector Card inside Sidebar */}
          {!isSidebarCollapsed && (
            <div className="p-3 bg-slate-50 dark:bg-slate-850 rounded-2xl border border-slate-200/80 dark:border-slate-800 space-y-1.5">
              <div className="text-[10px] uppercase font-bold tracking-wider text-slate-400 dark:text-slate-500">
                Active Ward / Student
              </div>
              {children.length > 1 ? (
                <select
                  value={selectedChildId}
                  onChange={(e) => setSelectedChildId(e.target.value)}
                  className="w-full p-2 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-xs font-bold text-slate-800 dark:text-slate-200 focus:outline-none focus:border-indigo-500"
                >
                  {children.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.user?.name} ({c.rollNumber})
                    </option>
                  ))}
                </select>
              ) : (
                <div>
                  <div className="text-xs font-bold text-slate-800 dark:text-slate-200 truncate">
                    {currentChild?.user?.name}
                  </div>
                  <div className="text-[10px] text-slate-500 dark:text-slate-400 font-mono">
                    {currentChild?.rollNumber} • {currentChild?.course?.code || currentChild?.department?.code}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Navigation Tabs */}
          <nav className="space-y-1">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => {
                    setActiveTab(tab.id);
                    setIsMobileNavOpen(false);
                  }}
                  title={isSidebarCollapsed ? tab.label : ''}
                  className={`w-full flex items-center ${
                    isSidebarCollapsed ? 'lg:justify-center px-3 py-3' : 'space-x-3 px-3 py-2.5'
                  } text-xs font-semibold rounded-xl transition-all ${
                    isActive
                      ? 'bg-indigo-600 text-white shadow-md shadow-indigo-200 dark:shadow-none font-bold'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white hover:bg-slate-50 dark:hover:bg-slate-850'
                  }`}
                >
                  <Icon className="w-4 h-4 flex-shrink-0" />
                  {(!isSidebarCollapsed || isMobileNavOpen) && <span className="truncate">{tab.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>
      </aside>

      {/* Right Main Content Area */}
      <div className="flex-1 w-full space-y-6 min-w-0">
        {/* Ward Header Summary Banner */}
        <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200/80 dark:border-slate-800 p-4 sm:p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center space-x-3.5">
            <div className="w-11 h-11 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 flex items-center justify-center font-bold text-lg border border-indigo-100 dark:border-indigo-900/50">
              {currentChild?.user?.name ? currentChild.user.name[0] : 'S'}
            </div>
            <div>
              <div className="flex items-center space-x-2">
                <h2 className="text-base sm:text-lg font-bold font-heading text-slate-900 dark:text-white">
                  {currentChild?.user?.name || 'Student Ward'}
                </h2>
                <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-50 dark:bg-indigo-950 text-indigo-600 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 font-mono">
                  {currentChild?.rollNumber}
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                {currentChild?.course?.name || currentChild?.department?.name} • Semester {currentChild?.semester?.number || 1} • Section {currentChild?.section || 'A'}
              </p>
            </div>
          </div>

          {children.length > 1 && (
            <div className="flex items-center space-x-2">
              <span className="text-xs text-slate-400 font-medium">Switch Ward:</span>
              <div className="flex space-x-1.5">
                {children.map((c) => (
                  <button
                    key={c.id}
                    onClick={() => setSelectedChildId(c.id)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-bold transition-all ${
                      c.id === selectedChildId
                        ? 'bg-indigo-600 text-white shadow-xs'
                        : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-400 hover:bg-slate-200 dark:hover:bg-slate-700'
                    }`}
                  >
                    {c.user?.name?.split(' ')[0]}
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>

      {/* ========================================================================= */}
      {/* TAB 1: OVERVIEW */}
      {/* ========================================================================= */}
      {activeTab === 'overview' && (
        !overviewData ? (
          <div className="py-20 text-center space-y-4">
            <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
            <p className="text-slate-500 font-semibold text-sm">Loading Child Overview & Academic Records...</p>
          </div>
        ) : (
        <div className="space-y-6 text-left">
          {/* Mandatory Low Attendance Alert (<75%) */}
          {overviewData.attendance.isAttendanceLow && (
            <div className="p-4 bg-rose-50 dark:bg-rose-950/40 border-l-4 border-rose-600 rounded-2xl flex items-start space-x-3 text-rose-800 dark:text-rose-200 animate-pulse">
              <ShieldAlert className="w-6 h-6 flex-shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
              <div>
                <div className="font-extrabold text-sm font-heading">
                  ATTENDANCE SHORTAGE ALERT ({overviewData.attendance.percentage}%)
                </div>
                <div className="text-xs mt-1 leading-relaxed">
                  {overviewData.attendance.warningMessage} Minimum 75% attendance is required per university regulations to be eligible for end-semester examinations. Please contact your ward's mentor or faculty immediately.
                </div>
              </div>
            </div>
          )}

          {/* KPI Cards Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {/* Card 1: Attendance */}
            <div className="bg-white dark:bg-slate-850 p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-2 min-w-0 overflow-hidden">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-semibold uppercase tracking-wider truncate">Attendance Rate</span>
                <UserCheck className={`w-5 h-5 shrink-0 ${overviewData.attendance.isAttendanceLow ? 'text-rose-600' : 'text-emerald-600'}`} />
              </div>
              <div className="flex items-baseline space-x-2 min-w-0">
                <span className={`text-3xl font-extrabold font-heading truncate ${overviewData.attendance.isAttendanceLow ? 'text-rose-600' : 'text-slate-900 dark:text-white'}`}>
                  {overviewData.attendance.percentage}%
                </span>
                <span className="text-xs text-slate-500 truncate">
                  ({overviewData.attendance.presentClasses}/{overviewData.attendance.totalClasses} classes)
                </span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                <div
                  className={`h-full ${overviewData.attendance.isAttendanceLow ? 'bg-rose-600' : 'bg-emerald-500'}`}
                  style={{ width: `${Math.min(overviewData.attendance.percentage, 100)}%` }}
                />
              </div>
              <div className="text-[11px] text-slate-400 truncate">
                {overviewData.attendance.isAttendanceLow ? '⚠️ Below mandatory 75%' : '✓ Good Standing (≥ 75%)'}
              </div>
            </div>

            {/* Card 2: Academic Aggregate */}
            <div className="bg-white dark:bg-slate-850 p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-2 min-w-0 overflow-hidden">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-semibold uppercase tracking-wider truncate">Academic Score</span>
                <Award className="w-5 h-5 text-indigo-600 shrink-0" />
              </div>
              <div className="flex items-baseline space-x-2 min-w-0">
                <span className="text-3xl font-extrabold font-heading text-slate-900 dark:text-white truncate">
                  {overviewData.academics.overallPercentage}%
                </span>
                <span className="text-xs text-slate-500 truncate">aggregate</span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 truncate">
                Evaluated across {overviewData.academics.totalSubjectsEvaluated} published subjects
              </div>
            </div>

            {/* Card 3: Pending Fees */}
            <div className="bg-white dark:bg-slate-850 p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-2 min-w-0 overflow-hidden">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-semibold uppercase tracking-wider truncate">Fee Clearance</span>
                <CreditCard className={`w-5 h-5 shrink-0 ${overviewData.fees.hasPendingDues ? 'text-amber-600' : 'text-emerald-600'}`} />
              </div>
              <div className="flex items-baseline space-x-2 min-w-0">
                <span className={`text-3xl font-extrabold font-heading truncate ${overviewData.fees.hasPendingDues ? 'text-amber-600' : 'text-emerald-600'}`}>
                  ₹{overviewData.fees.pendingAmount.toLocaleString('en-IN')}
                </span>
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400">
                {overviewData.fees.hasPendingDues ? 'Dues awaiting payment clearance' : 'All semester fees cleared'}
              </div>
            </div>

            {/* Card 4: Enrollment Details */}
            <div className="bg-white dark:bg-slate-850 p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-2">
              <div className="flex items-center justify-between text-slate-400">
                <span className="text-xs font-semibold uppercase tracking-wider">Current Program</span>
                <BookOpen className="w-5 h-5 text-blue-600" />
              </div>
              <div className="font-extrabold text-base text-slate-900 dark:text-white truncate">
                {overviewData.student.course?.name || 'B.Tech'}
              </div>
              <div className="text-xs text-slate-500 dark:text-slate-400">
                Semester {overviewData.student.semester?.number} • Sec {overviewData.student.section || 'A'}
              </div>
            </div>
          </div>

          {/* Today's Classes & Recent Results */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Today's Lectures */}
            <div className="bg-white dark:bg-slate-850 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base text-slate-900 dark:text-white font-heading flex items-center space-x-2">
                  <Clock className="w-4 h-4 text-indigo-600" />
                  <span>Today's Class Schedule</span>
                </h3>
                <span className="text-xs font-semibold text-slate-400">
                  {new Date().toLocaleDateString('en-US', { weekday: 'long' })}
                </span>
              </div>

              {overviewData.todaySchedule.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs italic">
                  No classes scheduled for today.
                </div>
              ) : (
                <div className="space-y-3">
                  {overviewData.todaySchedule.map((t) => (
                    <div
                      key={t.id}
                      className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-100 dark:border-slate-700/60 flex items-center justify-between"
                    >
                      <div>
                        <div className="font-bold text-xs text-slate-900 dark:text-white">
                          {t.subject?.name}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Room: {t.room} • Prof. {t.faculty?.user?.name || 'Faculty'}
                        </div>
                      </div>
                      <div className="px-2.5 py-1 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-600 dark:text-indigo-400 font-mono text-xs font-bold rounded-lg">
                        {t.startTime} - {t.endTime}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Recent Exam Results */}
            <div className="bg-white dark:bg-slate-850 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
              <div className="flex items-center justify-between">
                <h3 className="font-bold text-base text-slate-900 dark:text-white font-heading flex items-center space-x-2">
                  <Award className="w-4 h-4 text-indigo-600" />
                  <span>Recent Exam Scores</span>
                </h3>
                <button
                  onClick={() => setActiveTab('results')}
                  className="text-xs font-bold text-indigo-600 hover:underline flex items-center space-x-1"
                >
                  <span>Full Report</span>
                  <ChevronRight className="w-3.5 h-3.5" />
                </button>
              </div>

              {overviewData.academics.resultsPreview.length === 0 ? (
                <div className="p-8 text-center text-slate-400 text-xs italic">
                  No exam results published yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {overviewData.academics.resultsPreview.map((r) => (
                    <div
                      key={r.id}
                      className="p-3.5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-100 dark:border-slate-700/60 flex items-center justify-between"
                    >
                      <div>
                        <div className="font-bold text-xs text-slate-900 dark:text-white">
                          {r.subject?.name}
                        </div>
                        <div className="text-[11px] text-slate-500 dark:text-slate-400">
                          Score: {r.marks}/{r.maxMarks} • {r.remarks || 'Term Test'}
                        </div>
                      </div>
                      <span className={`px-2.5 py-1 rounded-lg text-xs font-extrabold ${
                        r.grade === 'A+' || r.grade === 'A'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                          : r.grade === 'B' || r.grade === 'C'
                            ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400'
                            : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400'
                      }`}>
                        Grade {r.grade}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
        )
      )}

      {/* ========================================================================= */}
      {/* TAB 2: DETAILED ATTENDANCE */}
      {/* ========================================================================= */}
      {activeTab === 'attendance' && attendanceData && (
        <div className="space-y-6 text-left">
          {/* Header Summary */}
          <div className="bg-white dark:bg-slate-850 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h2 className="text-xl font-bold font-heading text-slate-900 dark:text-white">
                Attendance Performance Log
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Mandatory minimum attendance required for examination hall ticket eligibility is 75%.
              </p>
            </div>
            <div className="flex items-center space-x-4">
              <div className="text-right">
                <div className="text-xs text-slate-400 uppercase font-semibold">Overall Attendance</div>
                <div className={`text-2xl font-black font-heading ${attendanceData.isOverallLow ? 'text-rose-600' : 'text-emerald-600'}`}>
                  {attendanceData.overallPercentage}%
                </div>
              </div>
              <div className="p-3 bg-slate-100 dark:bg-slate-800 rounded-2xl text-xs font-semibold text-slate-600 dark:text-slate-300">
                {attendanceData.totalPresent} Present / {attendanceData.totalClasses} Conducted
              </div>
            </div>
          </div>

          {/* Subject-Wise Breakdown Cards */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {attendanceData.subjectBreakdown.map((sub) => (
              <div
                key={sub.subjectId}
                className="bg-white dark:bg-slate-850 p-5 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-3"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <div className="font-bold text-sm text-slate-900 dark:text-white">{sub.subjectName}</div>
                    <div className="text-[11px] text-slate-400 font-mono">{sub.subjectCode}</div>
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
                    sub.isLow ? 'bg-rose-50 text-rose-600 dark:bg-rose-950/60' : 'bg-emerald-50 text-emerald-600 dark:bg-emerald-950/60'
                  }`}>
                    {sub.percentage}%
                  </span>
                </div>

                <div className="w-full bg-slate-100 dark:bg-slate-800 h-2 rounded-full overflow-hidden">
                  <div
                    className={`h-full ${sub.isLow ? 'bg-rose-500' : 'bg-emerald-500'}`}
                    style={{ width: `${Math.min(sub.percentage, 100)}%` }}
                  />
                </div>

                <div className="flex justify-between text-[11px] text-slate-500">
                  <span>Present: {sub.present} / {sub.total} classes</span>
                  {sub.isLow ? (
                    <span className="text-rose-600 font-bold">⚠️ Below 75%</span>
                  ) : (
                    <span className="text-emerald-600 font-bold">✓ Clear</span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Chronological Attendance Records Table */}
          <div className="bg-white dark:bg-slate-850 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm overflow-hidden p-6 space-y-4">
            <h3 className="font-bold text-base text-slate-900 dark:text-white font-heading">
              Complete Session History
            </h3>
            <div className="overflow-x-auto rounded-2xl border border-slate-100 dark:border-slate-800">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100 dark:border-slate-800">
                    <th className="p-3.5">Session Date</th>
                    <th className="p-3.5">Subject & Code</th>
                    <th className="p-3.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {attendanceData.records.length === 0 ? (
                    <tr>
                      <td colSpan={3} className="p-8 text-center text-slate-400 italic">No attendance records logged.</td>
                    </tr>
                  ) : (
                    attendanceData.records.map((rec) => (
                      <tr key={rec.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                        <td className="p-3.5 font-mono text-slate-600 dark:text-slate-300">{rec.date}</td>
                        <td className="p-3.5 font-semibold text-slate-900 dark:text-white">{rec.subject?.name}</td>
                        <td className="p-3.5">
                          <span className={`inline-flex px-2.5 py-1 rounded-lg text-[11px] font-bold ${
                            rec.status === 'PRESENT'
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                              : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400'
                          }`}>
                            {rec.status}
                          </span>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 3: EXAM RESULTS & REPORT CARD */}
      {/* ========================================================================= */}
      {activeTab === 'results' && resultsData && (
        <div className="bg-white dark:bg-slate-850 p-6 sm:p-8 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-6 text-left">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-4 border-b border-slate-100 dark:border-slate-800 gap-4">
            <div>
              <h2 className="text-xl font-bold font-heading text-slate-900 dark:text-white">
                Official Academic Performance Report
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                Student: <span className="font-bold text-slate-800 dark:text-slate-200">{resultsData.studentName}</span> • Roll No: <span className="font-mono font-bold">{resultsData.rollNumber}</span>
              </p>
            </div>
            <div className="p-3 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-700 dark:text-indigo-300 rounded-2xl text-right">
              <div className="text-[10px] uppercase font-semibold">Aggregate Percentage</div>
              <div className="text-2xl font-black font-heading">{resultsData.aggregatePercentage}%</div>
            </div>
          </div>

          <div className="overflow-x-auto rounded-2xl border border-slate-100 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100 dark:border-slate-800">
                  <th className="p-4">Subject</th>
                  <th className="p-4">Exam / Assessment</th>
                  <th className="p-4">Marks Obtained</th>
                  <th className="p-4">Maximum Marks</th>
                  <th className="p-4">Percentage</th>
                  <th className="p-4 text-center">Grade</th>
                  <th className="p-4">Faculty Remarks</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {resultsData.results.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="p-8 text-center text-slate-400 italic">No published exam results found.</td>
                  </tr>
                ) : (
                  resultsData.results.map((r) => {
                    const pct = r.maxMarks > 0 ? Math.round((r.marks / r.maxMarks) * 100) : 0;
                    return (
                      <tr key={r.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                        <td className="p-4 font-bold text-slate-900 dark:text-white">{r.subject?.name}</td>
                        <td className="p-4 text-slate-600 dark:text-slate-300">{r.exam?.title || 'Semester Evaluation'}</td>
                        <td className="p-4 font-mono font-bold text-slate-800 dark:text-slate-200">{r.marks}</td>
                        <td className="p-4 font-mono text-slate-500">{r.maxMarks}</td>
                        <td className="p-4 font-mono font-semibold">{pct}%</td>
                        <td className="p-4 text-center">
                          <span className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-black ${
                            r.grade === 'A+' || r.grade === 'A'
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                              : r.grade === 'B' || r.grade === 'C'
                                ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400'
                                : 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400'
                          }`}>
                            {r.grade}
                          </span>
                        </td>
                        <td className="p-4 text-slate-500 dark:text-slate-400 italic text-[11px]">{r.remarks || 'Standard evaluation'}</td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 4: FEES & RECEIPTS */}
      {/* ========================================================================= */}
      {activeTab === 'fees' && feesData && (
        <div className="space-y-6 text-left">
          {/* Summary Banner */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="p-5 bg-white dark:bg-slate-850 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
              <div className="text-xs font-semibold text-slate-400 uppercase">Total Dues Paid</div>
              <div className="text-2xl font-black font-heading text-emerald-600 mt-1">
                ₹{feesData.summary.totalPaid.toLocaleString('en-IN')}
              </div>
            </div>
            <div className="p-5 bg-white dark:bg-slate-850 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
              <div className="text-xs font-semibold text-slate-400 uppercase">Pending Balance</div>
              <div className="text-2xl font-black font-heading text-amber-600 mt-1">
                ₹{feesData.summary.totalPending.toLocaleString('en-IN')}
              </div>
            </div>
            <div className="p-5 bg-white dark:bg-slate-850 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm">
              <div className="text-xs font-semibold text-slate-400 uppercase">Overdue Amount</div>
              <div className="text-2xl font-black font-heading text-rose-600 mt-1">
                ₹{feesData.summary.totalOverdue.toLocaleString('en-IN')}
              </div>
            </div>
          </div>

          {/* Fee Records Table */}
          <div className="bg-white dark:bg-slate-850 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="font-bold text-base text-slate-900 dark:text-white font-heading">
              Fee Invoices & Digital Receipts
            </h3>
            <div className="overflow-x-auto rounded-2xl border border-slate-100 dark:border-slate-800">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100 dark:border-slate-800">
                    <th className="p-4">Fee Description</th>
                    <th className="p-4">Amount</th>
                    <th className="p-4 font-mono">Due Date</th>
                    <th className="p-4">Payment Status</th>
                    <th className="p-4 font-mono">Receipt Reference</th>
                    <th className="p-4">Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {feesData.feeRecords.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="p-8 text-center text-slate-400 italic">No fee records found.</td>
                    </tr>
                  ) : (
                    feesData.feeRecords.map((fee) => (
                      <tr key={fee.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                        <td className="p-4 font-bold text-slate-900 dark:text-white">{fee.title}</td>
                        <td className="p-4 font-mono font-bold text-slate-800 dark:text-slate-200">
                          ₹{fee.amount.toLocaleString('en-IN')}
                        </td>
                        <td className="p-4 font-mono text-slate-500">{fee.dueDate}</td>
                        <td className="p-4">
                          <span className={`inline-flex px-2.5 py-1 rounded-lg text-xs font-bold ${
                            fee.status === 'PAID'
                              ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                              : fee.status === 'OVERDUE'
                                ? 'bg-rose-50 text-rose-700 dark:bg-rose-950/60 dark:text-rose-400'
                                : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400'
                          }`}>
                            {fee.status}
                          </span>
                        </td>
                        <td className="p-4 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                          {fee.transactionId || 'Awaiting Clearance'}
                        </td>
                        <td className="p-4 text-slate-500 dark:text-slate-400 text-[11px]">{fee.remarks || '-'}</td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 5: CLASS TIMETABLE */}
      {/* ========================================================================= */}
      {activeTab === 'timetable' && (
        <div className="bg-white dark:bg-slate-850 p-6 sm:p-8 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4 text-left">
          <h2 className="text-xl font-bold font-heading text-slate-900 dark:text-white">
            Weekly Class Schedule
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Timetable allocated for {currentChild.department?.name} ({currentChild.course?.name}, Semester {currentChild.semester?.number}).
          </p>

          <div className="overflow-x-auto rounded-2xl border border-slate-100 dark:border-slate-800">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 uppercase tracking-wider font-semibold border-b border-slate-100 dark:border-slate-800">
                  <th className="p-4">Day</th>
                  <th className="p-4">Timing</th>
                  <th className="p-4">Subject</th>
                  <th className="p-4">Faculty Incharge</th>
                  <th className="p-4">Classroom</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {timetableData.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="p-8 text-center text-slate-400 italic">No timetable published for this course.</td>
                  </tr>
                ) : (
                  timetableData.map((slot) => (
                    <tr key={slot.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/40">
                      <td className="p-4 font-bold text-slate-900 dark:text-white">{slot.dayOfWeek}</td>
                      <td className="p-4 font-mono font-semibold text-indigo-600 dark:text-indigo-400">
                        {slot.startTime} - {slot.endTime}
                      </td>
                      <td className="p-4 font-semibold text-slate-800 dark:text-slate-200">
                        {slot.subject?.name} ({slot.subject?.code})
                      </td>
                      <td className="p-4 text-slate-600 dark:text-slate-300">
                        {slot.faculty?.user?.name || 'Assigned Faculty'}
                      </td>
                      <td className="p-4 font-mono text-slate-500">{slot.room}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 6: FACULTY CONTACT & INQUIRY NOTES */}
      {/* ========================================================================= */}
      {activeTab === 'faculty_contact' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 text-left">
          {/* Form: Send Inquiry Note to Professor */}
          <div className="bg-white dark:bg-slate-850 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="font-bold text-lg text-slate-900 dark:text-white font-heading flex items-center space-x-2">
              <MessageSquare className="w-5 h-5 text-indigo-600" />
              <span>Send Note to Faculty / Mentor</span>
            </h3>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Submit inquiries regarding your child's academic progress, attendance concerns, or schedule a parent-teacher meeting.
            </p>

            <form onSubmit={handleSendRemark} className="space-y-4 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Select Professor / Mentor</label>
                <select
                  value={remarkForm.facultyId}
                  onChange={(e) => setRemarkForm({ ...remarkForm, facultyId: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-indigo-500 text-slate-800 dark:text-slate-200"
                >
                  <option value="">General Academic Administration / HOD</option>
                  {facultyList.map((f) => (
                    <option key={f.facultyId} value={f.facultyId}>
                      {f.name} ({f.subject} - {f.department})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Subject</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Attendance clarification or Exam performance inquiry"
                  value={remarkForm.subject}
                  onChange={(e) => setRemarkForm({ ...remarkForm, subject: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-indigo-500 text-slate-800 dark:text-slate-200"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 dark:text-slate-300 mb-1">Message Description</label>
                <textarea
                  rows={4}
                  required
                  placeholder="Type your inquiry message here..."
                  value={remarkForm.message}
                  onChange={(e) => setRemarkForm({ ...remarkForm, message: e.target.value })}
                  className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl focus:outline-none focus:border-indigo-500 text-slate-800 dark:text-slate-200 resize-none"
                />
              </div>

              <button
                type="submit"
                disabled={submittingRemark}
                className="w-full py-3 bg-indigo-600 hover:bg-indigo-700 text-white font-bold rounded-xl shadow-md transition-all flex items-center justify-center space-x-2 disabled:bg-indigo-400"
              >
                {submittingRemark ? (
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Send Inquiry to Professor</span>
                  </>
                )}
              </button>
            </form>
          </div>

          {/* History of Sent Remarks & Faculty Responses */}
          <div className="bg-white dark:bg-slate-850 p-6 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4">
            <h3 className="font-bold text-lg text-slate-900 dark:text-white font-heading">
              Inquiry History & Responses
            </h3>

            {remarksList.length === 0 ? (
              <div className="p-8 text-center text-slate-400 text-xs italic">
                No inquiries submitted yet.
              </div>
            ) : (
              <div className="space-y-3">
                {remarksList.map((rem) => (
                  <div
                    key={rem.id}
                    className="p-4 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-100 dark:border-slate-700/60 space-y-2 text-xs"
                  >
                    <div className="flex items-start justify-between">
                      <div className="font-bold text-slate-900 dark:text-white">{rem.subject}</div>
                      <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                        rem.status === 'RESOLVED'
                          ? 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-400'
                          : rem.status === 'ACKNOWLEDGED'
                            ? 'bg-blue-50 text-blue-700 dark:bg-blue-950/60 dark:text-blue-400'
                            : 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-400'
                      }`}>
                        {rem.status}
                      </span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{rem.message}</p>
                    
                    {rem.facultyReply && (
                      <div className="mt-2 p-2.5 bg-indigo-50 dark:bg-indigo-950/40 rounded-xl border-l-2 border-indigo-600">
                        <div className="font-bold text-indigo-900 dark:text-indigo-300 text-[11px]">
                          Faculty Response {rem.faculty?.user?.name ? `(${rem.faculty.user.name})` : ''}:
                        </div>
                        <div className="text-slate-700 dark:text-slate-300 text-xs mt-0.5">{rem.facultyReply}</div>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 7: CAMPUS NOTICES & CIRCULARS */}
      {/* ========================================================================= */}
      {activeTab === 'notices' && (
        <div className="bg-white dark:bg-slate-850 p-6 sm:p-8 rounded-3xl border border-slate-200/80 dark:border-slate-800 shadow-sm space-y-4 text-left">
          <h2 className="text-xl font-bold font-heading text-slate-900 dark:text-white">
            Official Campus Notices & Bulletins
          </h2>

          <div className="space-y-4">
            {announcements.map((n) => (
              <div
                key={n.id}
                className="p-5 bg-slate-50 dark:bg-slate-800/60 rounded-2xl border border-slate-100 dark:border-slate-700/60 space-y-2 text-xs"
              >
                <div className="flex items-center justify-between">
                  <span className="font-extrabold text-sm text-slate-900 dark:text-white">{n.title}</span>
                  <span className="font-mono text-[11px] text-slate-400">
                    {new Date(n.createdAt).toLocaleDateString()}
                  </span>
                </div>
                <p className="text-slate-600 dark:text-slate-300 leading-relaxed text-xs">{n.content}</p>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* TAB 8: SETTINGS & PREFERENCES */}
      {/* ========================================================================= */}
      {activeTab === 'settings' && (
        <SettingsView
          user={user}
          profile={parentProfile}
          addNotification={addNotification}
          theme={theme}
          toggleTheme={toggleTheme}
          child={currentChild}
        />
      )}
      </div>
    </div>
  );
}
