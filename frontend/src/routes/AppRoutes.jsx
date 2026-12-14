import { Route, Routes } from 'react-router-dom'
import routeConfig from './routeConfig.js'

function AppRoutes() {
  return (
    <Routes>
      {routeConfig.map(({ path, element: Element }) => (
        <Route key={path} path={path} element={<Element />} />
      ))}
    </Routes>
  )
}

export default AppRoutes
