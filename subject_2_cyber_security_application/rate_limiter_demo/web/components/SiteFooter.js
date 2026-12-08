/* EQC footer, lifted from resources/forms-demo. */
export default function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="container">
        <div className="cols">
          <div>
            <h4>EQC Institute of Technology</h4>
            <p>Equinim College Pty Ltd, trading as EQC Institute of Technology. Launch your future in technology with real-world training and university pathways.</p>
            <p className="footer-creds">RTO no. 45758 &nbsp;|&nbsp; CRICOS: 03952E</p>
          </div>
          <div>
            <h4>Explore</h4>
            <ul>
              <li><a href="#">Courses</a></li>
              <li><a href="#">Campus Locations</a></li>
              <li><a href="#">University Pathways</a></li>
              <li><a href="#">Hall of Fame</a></li>
            </ul>
          </div>
          <div>
            <h4>Contact</h4>
            <ul>
              <li><a href="tel:1800338883">1800 338 883</a></li>
              <li><a href="mailto:hello@equinimcollege.com">hello@equinimcollege.com</a></li>
              <li><a href="#">Student Login</a></li>
            </ul>
          </div>
        </div>
        <div className="footer-bottom">
          <span>© 2026 EQC Institute of Technology. Awareness demonstration — not a real service.</span>
          <span><a href="#">Privacy Policy</a> &nbsp;·&nbsp; <a href="#">Terms &amp; Conditions</a></span>
        </div>
      </div>
    </footer>
  );
}
