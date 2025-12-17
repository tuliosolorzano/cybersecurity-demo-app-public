import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Link } from 'react-router-dom';
import { Button } from '../ui';

const HamburgerIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <line x1="4" x2="20" y1="6" y2="6" />
    <line x1="4" x2="20" y1="12" y2="12" />
    <line x1="4" x2="20" y1="18" y2="18" />
  </svg>
);

const CloseIcon = () => (
  <svg
    xmlns="http://www.w3.org/2000/svg"
    width="24"
    height="24"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <line x1="18" x2="6" y1="6" y2="18" />
    <line x1="6" x2="18" y1="6" y2="18" />
  </svg>
);

const MobileMenu = () => {
  const [isOpen, setIsOpen] = useState(false);

  const toggleMenu = () => {
    setIsOpen(!isOpen);
  };

  const closeMenu = () => {
    setIsOpen(false);
  };

  return (
    <>
      <Button 
        className="mobile-menu-toggle"
        onClick={toggleMenu}
        aria-label="Toggle menu"
        aria-expanded={isOpen}
      >
        {isOpen ? <CloseIcon /> : <HamburgerIcon />}
      </Button>

      {isOpen && typeof document !== 'undefined' && createPortal(
        <>
          <div className="mobile-menu-overlay" onClick={closeMenu} />
          <nav className="mobile-menu">
            <Button 
              className="mobile-menu-close"
              onClick={closeMenu}
              aria-label="Close menu"
            >
              <CloseIcon />
            </Button>
            <Link to="/" onClick={closeMenu}>
              Dashboard
            </Link>
            <Link to="/vulnerabilities" onClick={closeMenu}>
              Vulnerabilities
            </Link>
          </nav>
        </>,
        document.body
      )}
    </>
  );
};

export default MobileMenu;

