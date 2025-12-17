import type { ButtonHTMLAttributes } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  children: React.ReactNode;
}

export const Button = ({ 
  children, 
  className = '',
  ...props 
}: ButtonProps) => {
  return (
    <button
      className={`button ${className}`.trim()}
      {...props}
    >
      {children}
    </button>
  );
};

export default Button;