import { Link } from 'react-router-dom'

export default function Footer() {
  return (
    <footer className="bg-primary text-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:px-6 md:grid-cols-3">
        <div>
          <p className="text-[15px] font-semibold">CuraClinic</p>
          <p className="mt-2 text-label leading-6 text-white/75">
            Clinical management for visits, records, and the front desk.
          </p>
        </div>
        <div>
          <p className="text-[11px] font-semibold tracking-[0.12em] text-white/60 uppercase">Quick links</p>
          <ul className="mt-3 flex flex-col gap-2 text-label">
            <li><Link className="hover:text-white" to="/">Home</Link></li>
            <li><Link className="hover:text-white" to="/about">About Us</Link></li>
            <li><Link className="hover:text-white" to="/#services">Services</Link></li>
            <li><Link className="hover:text-white" to="/contact">Contact</Link></li>
          </ul>
        </div>
        <div>
          <p className="text-[11px] font-semibold tracking-[0.12em] text-white/60 uppercase">Portal</p>
          <p className="mt-3 text-label leading-6 text-white/75">
            Sign in with your clinic account to reach the desk that matches your role.
          </p>
          <Link to="/login" className="mt-3 inline-flex text-label font-semibold text-white hover:underline">
            Staff Sign In
          </Link>
        </div>
      </div>
      <p className="border-t border-white/10 px-4 py-4 text-center text-[12px] text-white/70">
        © {new Date().getFullYear()} CuraClinic. All rights reserved.
      </p>
    </footer>
  )
}
