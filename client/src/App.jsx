import { BrowserRouter, Routes, Route } from 'react-router-dom'
import Login from './Login'
import Profile from './Profile'
import CreateAccount from './CreateAccount'
import EditProfile from './EditProfile'
import JobList from './JobList'
import JobDetails from './JobDetails'
import Applications from './Applications'
import './App.css'
import SavedJobs from './SavedJobs'
import RecruiterHome from './RecruiterHome'
import RecruiterDashboard from './RecruiterDashboard'
import Navbar from './Components/Navbar'
import './Components/Navbar.css'
import Notifications from './Notifications'
import RequireAuth from './Components/RequireAuth'
import ApplicationDetails from './ApplicationDetails'
import RecruiterProfile from './RecruiterProfile'

function App() {
  return (
    <BrowserRouter>
      <Navbar />

      <Routes>
        <Route
          path="/notifications"
          element={
            <RequireAuth>
              <Notifications />
            </RequireAuth>
          }
        />
        <Route path="/login" element={<Login />} />
        <Route path="/create-account" element={<CreateAccount />} />
        <Route
          path="/recruiter"
          element={
            <RequireAuth>
              <RecruiterHome />
            </RequireAuth>
          }
        />
        <Route
          path="/recruiter/post"
          element={
            <RequireAuth>
              <RecruiterDashboard />
            </RequireAuth>
          }
        />
        <Route
          path="/recruiter/profile"
          element={
            <RequireAuth>
              <RecruiterProfile />
            </RequireAuth>
          }
        />
        <Route
          path="/recruiter/applications/:applicationId"
          element={
            <RequireAuth>
              <ApplicationDetails />
            </RequireAuth>
          }
        ></Route>
        <Route
          path="/profile"
          element={
            <RequireAuth>
              <Profile />
            </RequireAuth>
          }
        />
        <Route
          path="/profile/edit"
          element={
            <RequireAuth>
              <EditProfile />
            </RequireAuth>
          }
        />
        <Route
          path="/applications"
          element={
            <RequireAuth>
              <Applications />
            </RequireAuth>
          }
        />
        <Route
          path="/jobs"
          element={
            <RequireAuth>
              <JobList />
            </RequireAuth>
          }
        />
        <Route
          path="/jobs/:id"
          element={
            <RequireAuth>
              <JobDetails />
            </RequireAuth>
          }
        />
        <Route
          path="/saved-jobs"
          element={
            <RequireAuth>
              <SavedJobs />
            </RequireAuth>
          }
        />
        <Route
          path="/"
          element={
            <RequireAuth>
              <JobList />
            </RequireAuth>
          }
        />
      </Routes>
    </BrowserRouter>
  )
}

export default App
