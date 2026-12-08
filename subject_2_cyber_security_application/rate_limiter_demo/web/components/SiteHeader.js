import Link from "next/link";

/* EQC utility bar + main navigation, lifted from resources/forms-demo so this
 * demo matches the other awareness pages. Nav links point at the two demos. */
export default function SiteHeader() {
  return (
    <>
      {/* ================= TOP UTILITY BAR ================= */}
      <div className="utility-bar">
        <div className="container">
          <a href="tel:1800338883">📞 1800 338 883</a>
          <a href="mailto:hello@equinimcollege.com">hello@equinimcollege.com</a>
          <a className="student-login" href="#">Student Login</a>
        </div>
      </div>

      {/* ================= MAIN NAVIGATION ================= */}
      <header className="main-nav">
        <div className="container">
          <Link className="logo" href="/">
            <div className="logo-mark">EQC</div>
            <div className="logo-text">
              EQC Institute
              <span>OF TECHNOLOGY</span>
            </div>
          </Link>
          <nav>
            <ul>
              <li><Link href="/">DDoS Demo</Link></li>
              <li><Link href="/with-rate-limit">Rate Limiter</Link></li>
              <li><Link className="btn-apply" href="/with-rate-limit">Try the Limiter</Link></li>
            </ul>
          </nav>
        </div>
      </header>
    </>
  );
}
