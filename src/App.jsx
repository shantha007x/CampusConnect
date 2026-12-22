import { lazy, Suspense } from 'react'
import {
  ToastProvider,
  ErrorState,
  LoadingSkeleton,
  EmptyState,
} from '@/components/Glass'
import {
  BrowserRouter,
  Routes,
  Route,
  Navigate,
  Link,
  useLocation,
} from 'react-router-dom'
import { ShieldAlert, ArrowLeft } from 'lucide-react'

// Layouts
import { PublicLayout } from '@/layouts/PublicLayout'
import { DashboardLayout } from '@/layouts/DashboardLayout'

// Public pages
import { Landing } from '@/pages/public/Landing'
const Login = lazy(() =>
  import('@/pages/public/Login').then((m) => ({ default: m.Login })),
)
const Register = lazy(() =>
  import('@/pages/public/Register').then((m) => ({ default: m.Register })),
)
const Explore = lazy(() =>
  import('@/pages/public/Explore').then((m) => ({ default: m.Explore })),
)
const ProgramDetails = lazy(() =>
  import('@/pages/public/ProgramDetails').then((m) => ({
    default: m.ProgramDetails,
  })),
)
const DepartmentDirectory = lazy(() =>
  import('@/pages/public/DepartmentDirectory').then((m) => ({
    default: m.DepartmentDirectory,
  })),
)
const DepartmentDetails = lazy(() =>
  import('@/pages/public/DepartmentDetails').then((m) => ({
    default: m.DepartmentDetails,
  })),
)
const HelpContact = lazy(() =>
  import('@/pages/public/HelpContact').then((m) => ({
    default: m.HelpContact,
  })),
)

// Dashboard pages
const StudentDashboard = lazy(() =>
  import('@/pages/student/Dashboard').then((m) => ({
    default: m.StudentDashboard,
  })),
)
const FacultyDashboard = lazy(() =>
  import('@/pages/faculty/Dashboard').then((m) => ({
    default: m.FacultyDashboard,
  })),
)
const OrganiserDashboard = lazy(() =>
  import('@/pages/organiser/Dashboard').then((m) => ({
    default: m.OrganiserDashboard,
  })),
)
const AdminDashboard = lazy(() =>
  import('@/pages/admin/Dashboard').then((m) => ({
    default: m.AdminDashboard,
  })),
)
const MyPrograms = lazy(() =>
  import('@/pages/dashboard/MyPrograms').then((m) => ({
    default: m.MyPrograms,
  })),
)
const ProgramForm = lazy(() =>
  import('@/pages/dashboard/ProgramForm').then((m) => ({
    default: m.ProgramForm,
  })),
)
const Profile = lazy(() =>
  import('@/pages/dashboard/Profile').then((m) => ({ default: m.Profile })),
)
const Campus = lazy(() => import('./Campus'))
import Tools from './Tools'
// Auth context
import { useAuth } from '@/context/AuthContext'

const ROLE_DASHBOARD_PATHS = {
  student: '/dashboard/student',
  faculty: '/dashboard/faculty',
  organiser: '/dashboard/organiser',
  admin: '/dashboard/admin',
}

const STAFF_ROLES = ['faculty', 'organiser', 'admin']

const AccessDenied = () => (
  <EmptyState title="Access denied">
    <ShieldAlert />
    <p>This page is unavailable for your role.</p>
    <Link className="btn" to="/dashboard">
      <ArrowLeft />
      Back to my dashboard
    </Link>
  </EmptyState>
)

// Protects a route: requires login, and optionally a specific role.
// This is a UX convenience only — the server enforces the same rules on every API call.
const ProtectedRoute = ({ children, allowedRoles }) => {
  const { user, isLoading, error, retry } = useAuth()
  const location = useLocation()
  if (isLoading) return <LoadingSkeleton />
  if (error) return <ErrorState error={error} retry={retry} />
  if (!user)
    return <Navigate to="/login" state={{ from: location.pathname }} replace />
  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return <AccessDenied />
  }

  // Children may be a single element or a layout with nested routes
  return children
}

const DashboardIndex = () => {
  const { user } = useAuth()
  return (
    <Navigate
      to={ROLE_DASHBOARD_PATHS[user?.role] || '/dashboard/profile'}
      replace
    />
  )
}

function App() {
  return (
    <BrowserRouter>
      <ToastProvider>
        <Tools />
        <Suspense fallback={<LoadingSkeleton />}>
          <Routes>
            {/* Public routes */}
            <Route path="/" element={<PublicLayout />}>
              <Route index element={<Entry/>}/>
              <Route path="verify/:id" element={<Campus page="verify" />} />
              <Route path="login" element={<Login />} />
              <Route path="register" element={<Register />} />
              <Route path="explore" element={<Explore />} />
              <Route path="programs/:id" element={<ProgramDetails />} />
              <Route path="departments" element={<DepartmentDirectory />} />
              <Route path="departments/:id" element={<DepartmentDetails />} />
              <Route path="help" element={<HelpContact />} />
            </Route>

            {/* Authenticated dashboard routes */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardLayout />
                </ProtectedRoute>
              }
            >
              <Route index element={<DashboardIndex />} />

              <Route
                path="student"
                element={
                  <ProtectedRoute allowedRoles={['student']}>
                    <StudentDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="faculty"
                element={
                  <ProtectedRoute allowedRoles={['faculty']}>
                    <FacultyDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="organiser"
                element={
                  <ProtectedRoute allowedRoles={['organiser']}>
                    <OrganiserDashboard />
                  </ProtectedRoute>
                }
              />
              <Route
                path="admin"
                element={
                  <ProtectedRoute allowedRoles={['admin']}>
                    <AdminDashboard />
                  </ProtectedRoute>
                }
              />

              <Route
                path="programs"
                element={
                  <ProtectedRoute allowedRoles={STAFF_ROLES}>
                    <MyPrograms />
                  </ProtectedRoute>
                }
              />
              <Route
                path="programs/new"
                element={
                  <ProtectedRoute allowedRoles={STAFF_ROLES}>
                    <ProgramForm />
                  </ProtectedRoute>
                }
              />
              <Route
                path="programs/:id/edit"
                element={
                  <ProtectedRoute allowedRoles={STAFF_ROLES}>
                    <ProgramForm />
                  </ProtectedRoute>
                }
              />

              <Route
                path="profile"
                element={
                  <ProtectedRoute>
                    <Profile />
                  </ProtectedRoute>
                }
              />

              {[
                'calendar',
                'notifications',
                'certificates',
                'attendance',
                'hub',
                'assistant',
                'identity',
                'insights',
                'career',
              ].map((page) => (
                <Route
                  key={page}
                  path={page}
                  element={<Campus page={page} />}
                />
              ))}
            </Route>

            {/* Catch-all */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </Suspense>
      </ToastProvider>
    </BrowserRouter>
  )
}

export default App
function Entry(){const {user,isLoading,error,retry}=useAuth();if(isLoading)return <LoadingSkeleton/>;if(error)return <ErrorState error={error} retry={retry}/>;return user?<Landing/>:<Navigate to="/login" replace/>}
