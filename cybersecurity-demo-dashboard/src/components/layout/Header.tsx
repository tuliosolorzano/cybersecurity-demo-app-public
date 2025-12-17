import { useEffect, useState, useRef } from 'react';
import { Link } from 'react-router-dom';
import { ThemeToggle } from '../utils';
import MobileMenu from './MobileMenu';

const Header = () => {
  const [isHidden, setIsHidden] = useState(false);
  const lastScrollY = useRef(0);
  const SCROLL_THRESHOLD = 250;

  useEffect(() => {
    const handleScroll = () => {
      const currentScrollY = window.scrollY;
      const scrollDifference = Math.abs(currentScrollY - lastScrollY.current);
      
      // Only process if scroll difference is significant (prevents micro-movements)
      if (scrollDifference < 5) {
        return;
      }
      
      // Header stays fixed and visible until we've scrolled down 250px
      if (currentScrollY <= SCROLL_THRESHOLD) {
        setIsHidden(false);
      } else {
        // After 250px, hide/show based on scroll direction
        if (currentScrollY > lastScrollY.current) {
          // Scrolling DOWN past 250px - hide header (slide up/away)
          setIsHidden(true);
        } else if (currentScrollY < lastScrollY.current) {
          // Scrolling UP - show header (slide back down)
          setIsHidden(false);
        }
      }
      
      lastScrollY.current = currentScrollY;
    };

    // Throttle scroll events for better performance
    let ticking = false;
    const throttledHandleScroll = () => {
      if (!ticking) {
        window.requestAnimationFrame(() => {
          handleScroll();
          ticking = false;
        });
        ticking = true;
      }
    };

    // Initialize scroll position
    lastScrollY.current = window.scrollY;
    
    window.addEventListener('scroll', throttledHandleScroll, { passive: true });
    
    return () => {
      window.removeEventListener('scroll', throttledHandleScroll);
    };
  }, []);

  return (
    <header className={isHidden ? 'header-hidden' : ''}>
      <nav>
        <div className='logo'>Cyber Security App</div>
        <div className="nav-links">
          <Link to="/">
            Dashboard
          </Link>
          <Link to="/vulnerabilities">
            Vulnerabilities
          </Link>
        </div>
      </nav>
      <div className="toggles">
        <ThemeToggle />
        <MobileMenu />
      </div>
      
    </header>
  );
};

export default Header;

