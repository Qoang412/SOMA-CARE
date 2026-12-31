import { useEffect, useState } from 'react'
import Login from './components/Login'
import api from './services/api'
import {
  getStoredUser,
  logout,
  type AuthUser,
} from './services/auth'
import './App.css'

type Page = 'Dashboard' | 'Students' | 'Attendance' | 'Messages' | 'Reports' | 'Settings'

const navigation: { name: Page; icon: string }[] = [
  { name: 'Dashboard', icon: '⌂' },
  { name: 'Students', icon: '♙' },
  { name: 'Attendance', icon: '✓' },
  { name: 'Messages', icon: '✉' },
  { name: 'Reports', icon: '▤' },
  { name: 'Settings', icon: '⚙' },
]

interface StudentRecord {
  _id: string
  firstName: string
  lastName: string
  admissionNumber: string
  className: string
  schoolId: string
  isActive: boolean
}

interface AttendanceRecord {
  _id: string
  studentId: StudentRecord
  date: string
  status: 'present' | 'absent' | 'late'
}

const today = new Date().toLocaleDateString('en-GB', {
  weekday: 'long',
  day: 'numeric',
  month: 'long',
  year: 'numeric',
})
const currentYear = new Date().getFullYear()

function App() {
  const [activePage, setActivePage] = useState<Page>('Dashboard')
  const [search, setSearch] = useState('')
  const [user, setUser] = useState<AuthUser | null>(() => getStoredUser())
  const [students, setStudents] = useState<StudentRecord[]>([])
  const [attendanceRecords, setAttendanceRecords] = useState<AttendanceRecord[]>([])
  const [loadingData, setLoadingData] = useState(false)
  const [studentError, setStudentError] = useState('')
  const [attendanceMessage, setAttendanceMessage] = useState('')

  useEffect(() => {
    let isActive = true

    async function loadSchoolData() {
      if (!user) {
        setLoadingData(false)
        return
      }

      setLoadingData(true)
      setStudentError('')
      setAttendanceMessage('')

      try {
        const response = await api.get<StudentRecord[]>('/students')
        if (isActive) setStudents(response.data)
      } catch (error: unknown) {
        if (isActive) {
          setStudentError(
            'Student records could not be loaded. Your account may not have permission to view them.'
          )
        }
      }

      if (user.schoolId) {
        try {
          const localDate = new Date(
            Date.now() - new Date().getTimezoneOffset() * 60000
          ).toISOString().slice(0, 10)

          const response = await api.get<AttendanceRecord[]>(
            `/attendance/${localDate}`,
            { params: { schoolId: user.schoolId } }
          )

          if (isActive) setAttendanceRecords(response.data)
        } catch (error: unknown) {
          if (isActive) {
            setAttendanceMessage(
              'Today’s attendance could not be loaded. Check your school access.'
            )
          }
        }
      } else if (isActive) {
        setAttendanceMessage(
          'Attendance requires a school assignment. An administrator must select a school to view its attendance.'
        )
      }

      if (isActive) setLoadingData(false)
    }

    loadSchoolData()

    return () => {
      isActive = false
    }
  }, [user])

  function handleLogout() {
    logout()
    setUser(null)
    setActivePage('Dashboard')
    setSearch('')
  }

  if (!user) {
    return <Login onLogin={setUser} />
  }

  const filteredStudents = students.filter((student) =>
    `${student.firstName} ${student.lastName} ${student.admissionNumber} ${student.className}`
      .toLowerCase()
      .includes(search.toLowerCase()),
  )

  const presentCount = attendanceRecords.filter(
    (record) => record.status === 'present'
  ).length
  const absentCount = attendanceRecords.filter(
    (record) => record.status === 'absent'
  ).length
  const lateCount = attendanceRecords.filter(
    (record) => record.status === 'late'
  ).length

  function openPage(page: Page) {
    setActivePage(page)
    setSearch('')
  }

  function renderStudents() {
    return (
      <section className="panel page-panel">
        <div className="panel-heading">
          <div>
            <h2>Student Directory</h2>
            <p>Live student records from your school database.</p>
          </div>
          <input
            className="search-input"
            type="search"
            placeholder="Search students..."
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search students"
          />
        </div>

        {loadingData && <p className="stat-note">Loading school records...</p>}
        {studentError && <div className="login-error" role="alert">{studentError}</div>}
        {attendanceMessage && <div className="login-error" role="status">{attendanceMessage}</div>}
        {loadingData && <p className="stat-note">Loading attendance...</p>}
        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>STUDENT ID</th>
                <th>STUDENT NAME</th>
                <th>SCHOOL</th>
                <th>GRADE</th>
                <th>TODAY'S STATUS</th>
              </tr>
            </thead>
            <tbody>
              {filteredStudents.map((student) => (
                <tr key={student._id}>
                  <td>{student.admissionNumber}</td>
                  <td className="student-name">
                    {student.firstName} {student.lastName}
                  </td>
                  <td>{student.schoolId || '—'}</td>
                  <td>{student.className}</td>
                  <td>
                    {(() => {
                      const record = attendanceRecords.find(
                        (item) =>
                          item.studentId?._id === student._id
                      )
                      return record ? (
                        <span className={`status ${record.status}`}>
                          {record.status}
                        </span>
                      ) : 'Not recorded'
                    })()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {filteredStudents.length === 0 && (
          <div className="empty-state">No students match your search.</div>
        )}
        <div className="coming-label">LIVE STUDENT RECORDS</div>
      </section>
    )
  }

  function renderAttendance() {
    return (
      <section className="panel page-panel">
        <div className="panel-heading">
          <div>
            <h2>Attendance Records</h2>
            <p>Attendance records retrieved from your school database.</p>
          </div>
          <span className="date-display">{today}</span>
        </div>

        <div className="table-wrapper">
          <table>
            <thead>
              <tr>
                <th>STUDENT</th>
                <th>STUDENT ID</th>
                <th>SCHOOL</th>
                <th>STATUS</th>
              </tr>
            </thead>
            <tbody>
              {attendanceRecords.map((record) => (
                <tr key={record._id}>
                  <td className="student-name">
                    {record.studentId
                      ? `${record.studentId.firstName} ${record.studentId.lastName}`
                      : 'Student unavailable'}
                  </td>
                  <td>{record.studentId?.admissionNumber || '—'}</td>
                  <td>{record.studentId?.className || '—'}</td>
                  <td>
                    <span className={`status ${record.status}`}>
                      {record.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="coming-label">LIVE ATTENDANCE RECORDS</div>
      </section>
    )
  }

  function renderPlaceholder() {
    const descriptions: Record<'Messages' | 'Reports' | 'Settings', string> = {
      Messages: 'Communication between parents, teachers and school management will be available here.',
      Reports: 'School attendance summaries and student reports will be available here.',
      Settings: 'Manage your account and SOMA-CARE preferences here.',
    }

    const page = activePage as 'Messages' | 'Reports' | 'Settings'

    return (
      <section className="panel page-panel">
        <div className="empty-state">
          <div className="empty-icon">
            {navigation.find((item) => item.name === activePage)?.icon}
          </div>
          <h3>{activePage}</h3>
          <p>{descriptions[page]}</p>
          <span className="coming-label">COMING SOON</span>
        </div>
      </section>
    )
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <div className="brand">
          <div className="brand-logo">S</div>
          <div>
            <h2>SOMA-CARE</h2>
            <span>School & Family Connect</span>
          </div>
        </div>

        <div className="nav-label">MAIN MENU</div>

        <nav className="navigation" aria-label="Main navigation">
          {navigation.map((item) => (
            <button
              key={item.name}
              type="button"
              className={`nav-item ${activePage === item.name ? 'active' : ''}`}
              onClick={() => openPage(item.name)}
            >
              <span className="nav-icon">{item.icon}</span>
              {item.name}
              {activePage === item.name && <span className="active-indicator" />}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon">?</div>
            <strong>Need assistance?</strong>
            <p>Stay connected with your school community through SOMA-CARE.</p>
          </div>

          <div className="profile">
            <div className="avatar">
              {user.firstName.charAt(0).toUpperCase()}
              {user.lastName.charAt(0).toUpperCase()}
            </div>
            <div className="profile-info">
              <strong>{user.firstName} {user.lastName}</strong>
              <span>{user.role}</span>
            </div>
            <button
              className="logout-button"
              type="button"
              onClick={handleLogout}
              title="Sign out"
            >
              Logout
            </button>
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="breadcrumb">
            <span>SOMA-CARE</span>
            <span>/</span>
            <strong>{activePage}</strong>
          </div>

          <div className="topbar-right">
            <span className="language">EN / SW</span>
            <button className="notification" type="button" aria-label="Notifications">
              ♧
            </button>
            <div className="top-avatar">
              {user.firstName.charAt(0).toUpperCase()}
              {user.lastName.charAt(0).toUpperCase()}
            </div>
          </div>
        </header>

        <div className="page-container">
          {activePage === 'Dashboard' ? (
            <>
              <section className="welcome-section">
                <div>
                  <div className="eyebrow">SCHOOL OVERVIEW</div>
                  <h1>Welcome to SOMA-CARE 👋</h1>
                  <p>Connecting schools, parents and learners for a better future.</p>
                </div>
                <div className="date-display">
                  <span>◷</span> {today}
                </div>
              </section>

              <section className="stats-grid">
                <div className="stat-card">
                  <div className="stat-top">
                    Total Students
                    <span className="stat-icon green">♙</span>
                  </div>
                  <h2>{students.length}</h2>
                  <div className="stat-note">Registered students</div>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    Present Today
                    <span className="stat-icon blue">✓</span>
                  </div>
                  <h2>{presentCount}</h2>
                  <div className="stat-note">Recorded as present</div>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    Absent Today
                    <span className="stat-icon orange">!</span>
                  </div>
                  <h2>{absentCount}</h2>
                  <div className="stat-note">Recorded as absent</div>
                </div>

                <div className="stat-card">
                  <div className="stat-top">
                    Late Today
                    <span className="stat-icon purple">◷</span>
                  </div>
                  <h2>{lateCount}</h2>
                  <div className="stat-note">Recorded as late</div>
                </div>
              </section>

              <section className="dashboard-grid">
                <div className="panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Recent Attendance</h2>
                      <p>Today’s recorded attendance</p>
                    </div>
                    <button
                      className="outline-button"
                      type="button"
                      onClick={() => openPage('Attendance')}
                    >
                      View Attendance →
                    </button>
                  </div>

                  {attendanceMessage && <p className="stat-note">{attendanceMessage}</p>}
                  {loadingData && <p className="stat-note">Loading attendance...</p>}
                  <div className="table-wrapper">
                    <table>
                      <thead>
                        <tr>
                          <th>STUDENT NAME</th>
                          <th>STUDENT ID</th>
                          <th>GRADE</th>
                          <th>STATUS</th>
                        </tr>
                      </thead>
                      <tbody>
                        {attendanceRecords.slice(0, 4).map((record) => (
                          <tr key={record._id}>
                            <td className="student-name">
                              {record.studentId
                                ? `${record.studentId.firstName} ${record.studentId.lastName}`
                                : 'Student unavailable'}
                            </td>
                            <td>{record.studentId?.admissionNumber || '—'}</td>
                            <td>{record.studentId?.className || '—'}</td>
                            <td>
                              <span className={`status ${record.status}`}>
                                {record.status}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <div className="coming-label">DEMONSTRATION DATA</div>
                </div>

                <div className="panel quick-panel">
                  <div className="panel-heading">
                    <div>
                      <h2>Quick Actions</h2>
                      <p>Navigate to key sections</p>
                    </div>
                  </div>

                  <button className="quick-action" type="button" onClick={() => openPage('Students')}>
                    <span className="quick-icon green">♙</span>
                    <span>
                      <strong>View Students</strong>
                      <small>Browse student directory</small>
                    </span>
                    <span className="arrow">→</span>
                  </button>

                  <button className="quick-action" type="button" onClick={() => openPage('Attendance')}>
                    <span className="quick-icon blue">✓</span>
                    <span>
                      <strong>Check Attendance</strong>
                      <small>View daily attendance</small>
                    </span>
                    <span className="arrow">→</span>
                  </button>

                  <button className="quick-action" type="button" onClick={() => openPage('Messages')}>
                    <span className="quick-icon orange">✉</span>
                    <span>
                      <strong>Messages</strong>
                      <small>School communication</small>
                    </span>
                    <span className="arrow">→</span>
                  </button>

                  <button className="quick-action" type="button" onClick={() => openPage('Reports')}>
                    <span className="quick-icon purple">▤</span>
                    <span>
                      <strong>View Reports</strong>
                      <small>Explore school reports</small>
                    </span>
                    <span className="arrow">→</span>
                  </button>
                </div>
              </section>

              <div className="notice">
                <div className="notice-icon">i</div>
                <div>
                  <strong>Live SOMA-CARE school overview</strong>
                  <p>
                    Dashboard figures are based on records retrieved from the backend.
                    Attendance figures reflect records available for today.
                  </p>
                </div>
              </div>
            </>
          ) : activePage === 'Students' ? (
            renderStudents()
          ) : activePage === 'Attendance' ? (
            renderAttendance()
          ) : (
            renderPlaceholder()
          )}

          <footer className="footer">
            <span>© {currentYear} SOMA-CARE. All rights reserved.</span>
            <span>Supporting quality education through connection.</span>
          </footer>
        </div>
      </main>
    </div>
  )
}

export default App
