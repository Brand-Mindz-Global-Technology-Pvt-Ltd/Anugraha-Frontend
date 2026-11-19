import React, { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Mail, Lock, Eye, EyeOff, CheckCircle2 } from 'lucide-react';
import loginImg from '../../assets/Images/login/anugraha_desktop.png';
import loginMobileImg from '../../assets/Images/login/anugraha mobile.png';
import logoImg from '../../assets/Images/logo.png';
import './Login.css';
import { fetchCustomerWishlist } from '../../services/wishlistService';
import api from '../../services/api';
import { firebaseAuth, googleProvider } from '../../services/firebase';
import { signInWithPopup } from 'firebase/auth';

export default function Login() {
  const navigate = useNavigate();

  // Hide website Header, TopBar, and Footer to create standalone authentication page
  useEffect(() => {
    const header = document.querySelector('.app-header');
    const topbar = document.querySelector('.topbar');
    const footer = document.querySelector('.app-footer');

    const prevHeaderDisplay = header ? header.style.display : '';
    const prevTopbarDisplay = topbar ? topbar.style.display : '';
    const prevFooterDisplay = footer ? footer.style.display : '';

    if (header) header.style.display = 'none';
    if (topbar) topbar.style.display = 'none';
    if (footer) footer.style.display = 'none';

    return () => {
      if (header) header.style.display = prevHeaderDisplay;
      if (topbar) topbar.style.display = prevTopbarDisplay;
      if (footer) footer.style.display = prevFooterDisplay;
    };
  }, []);

  const [formData, setFormData] = useState({
    emailOrPhone: '',
    password: '',
  });

  const [errors, setErrors] = useState({});
  const [touched, setTouched] = useState({});
  const [showPassword, setShowPassword] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isGoogleSubmitting, setIsGoogleSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState(false);

  const completeLogin = (customer) => {
    const customerMongoId = customer.id || customer._id;

    localStorage.setItem('customerToken', customer.token);
    localStorage.setItem('customerId', customer.customerId);
    localStorage.setItem('customerMongoId', customerMongoId);
    localStorage.setItem(
      'customerUser',
      JSON.stringify({
        id: customerMongoId,
        customerId: customer.customerId,
        name: customer.name,
        email: customer.email,
        phone: customer.phone || '',
      })
    );

    window.dispatchEvent(new Event('authChanged'));
    window.dispatchEvent(new Event('wishlistUpdated'));

    fetchCustomerWishlist().catch(() => {});

    setSubmitSuccess(true);
    setTimeout(() => {
      navigate('/');
    }, 1500);
  };

  const validateField = (name, value) => {
    switch (name) {
      case 'emailOrPhone':
        if (!value.trim()) return 'Email or phone number is required';
        return '';
      case 'password':
        if (!value) return 'Password is required';
        if (value.length < 6) return 'Password must be at least 6 characters';
        return '';
      default:
        return '';
    }
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));

    if (touched[name]) {
      const error = validateField(name, value);
      setErrors((prev) => ({ ...prev, [name]: error }));
    }
  };

  const handleBlur = (e) => {
    const { name, value } = e.target;
    setTouched((prev) => ({ ...prev, [name]: true }));
    const error = validateField(name, value);
    setErrors((prev) => ({ ...prev, [name]: error }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    const newErrors = {};

    Object.keys(formData).forEach((key) => {
      const error = validateField(key, formData[key]);
      if (error) newErrors[key] = error;
    });

    setErrors(newErrors);

    setTouched({
      emailOrPhone: true,
      password: true,
    });

    if (Object.keys(newErrors).length > 0) return;

    setIsSubmitting(true);
    setSubmitSuccess(false);

    try {
      const identifier = formData.emailOrPhone.trim();
      const isEmail = identifier.includes('@');

      const response = await fetch(
        `${import.meta.env.VITE_API_URL}/customers/login`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          body: JSON.stringify(
            isEmail
              ? { email: identifier, password: formData.password }
              : { phone: identifier, password: formData.password }
          ),
        }
      );

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.message || "Login failed");
      }

      completeLogin(result.data);
    } catch (error) {
      alert(error.message || "Login failed. Please try again.");
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleGoogleLogin = async () => {
    setIsGoogleSubmitting(true);
    setSubmitSuccess(false);

    try {
      const { user } = await signInWithPopup(firebaseAuth, googleProvider);
      const idToken = await user.getIdToken();
      const response = await api.post('/customers/google-login', { idToken });
      const customer = response.data?.data;

      if (!customer?.token) {
        throw new Error(response.data?.message || 'Google login failed.');
      }

      completeLogin(customer);
    } catch (error) {
      if (
        error.code !== 'auth/popup-closed-by-user' &&
        error.code !== 'auth/cancelled-popup-request'
      ) {
        alert(
          error.response?.data?.message ||
            error.message ||
            'Google login failed. Please try again.'
        );
      }
    } finally {
      setIsGoogleSubmitting(false);
    }
  };

  return (
    <div className="login-page-wrapper">
      {/* Main Login Card with authentic background */}
      <div className="login-card">
        {/* Form panel placed inside the blank cream panel on the right */}
        <div className="login-form-panel">
          {/* Centered Anugraha Fashions Logo */}
          <div className="login-brand-logo-wrap">
            <img
              src={logoImg}
              alt="Anugraha Fashions"
              className="login-brand-logo-img"
            />
          </div>

          {/* Ornamental Divider */}
          <div className="ornamental-divider" aria-hidden="true">
            <span className="ornament-line"></span>
            <span className="ornament-icon">✦</span>
            <span className="ornament-line"></span>
          </div>

          {/* Heading and Subtitle */}
          <h1 className="login-title">Login</h1>
          <p className="login-tagline">
            Continue your journey of timeless jewellery.
          </p>

          {/* Success Notification */}
          {submitSuccess && (
            <div className="login-feedback success">
              <CheckCircle2 size={15} />
              <span>Login successful! Welcome back...</span>
            </div>
          )}

          {/* Login Form */}
          <form className="login-form" onSubmit={handleSubmit} noValidate>
            {/* 1. Email or Phone Number */}
            <div className="form-field-group">
              <div className={`input-pill ${errors.emailOrPhone && touched.emailOrPhone ? 'has-error' : ''}`}>
                <span className="pill-icon">
                  <Mail size={16} strokeWidth={1.5} />
                </span>
                <input
                  type="text"
                  name="emailOrPhone"
                  placeholder="Email or Phone Number"
                  value={formData.emailOrPhone}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  autoComplete="username"
                />
              </div>
              {errors.emailOrPhone && touched.emailOrPhone && (
                <span className="field-error-text">{errors.emailOrPhone}</span>
              )}
            </div>

            {/* 2. Password */}
            <div className="form-field-group">
              <div className={`input-pill ${errors.password && touched.password ? 'has-error' : ''}`}>
                <span className="pill-icon">
                  <Lock size={16} strokeWidth={1.5} />
                </span>
                <input
                  type={showPassword ? 'text' : 'password'}
                  name="password"
                  placeholder="Password"
                  value={formData.password}
                  onChange={handleChange}
                  onBlur={handleBlur}
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  className="eye-toggle-btn"
                  onClick={() => setShowPassword((prev) => !prev)}
                  tabIndex={-1}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? (
                    <EyeOff size={16} strokeWidth={1.5} />
                  ) : (
                    <Eye size={16} strokeWidth={1.5} />
                  )}
                </button>
              </div>
              {errors.password && touched.password && (
                <span className="field-error-text">{errors.password}</span>
              )}
            </div>

            {/* Forgot Password Link */}
            <div className="login-forgot-row">
              <a
                href="#forgot-password"
                onClick={(e) => {
                  e.preventDefault();
                  alert("For password reset assistance, please contact Anugraha support at support@anugrahafashions.com or call +91 98765 43210.");
                }}
                className="forgot-password-link"
              >
                Forgot Password?
              </a>
            </div>

            {/* Log In Action Button */}
            <button
              type="submit"
              className="login-cta-btn"
              disabled={isSubmitting || isGoogleSubmitting}
            >
              {isSubmitting ? (
                'Logging In...'
              ) : (
                <>
                  Login <span className="cta-arrow">→</span>
                </>
              )}
            </button>
            <button
              type="button"
              className="login-cta-btn login-google-btn"
              onClick={handleGoogleLogin}
              disabled={isSubmitting || isGoogleSubmitting}
            >
              <svg
                className="login-google-icon"
                viewBox="0 0 48 48"
                aria-hidden="true"
              >
                <path
                  fill="#EA4335"
                  d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                />
                <path
                  fill="#4285F4"
                  d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.76 7.18l7.73 6C44.42 38.08 47 31.84 47 24.55z"
                />
                <path
                  fill="#FBBC05"
                  d="M10.53 28.59A14.4 14.4 0 0 1 9.75 24c0-1.59.27-3.13.76-4.59l-7.98-6.19A23.9 23.9 0 0 0 0 24c0 3.87.93 7.52 2.56 10.78l7.97-6.19z"
                />
                <path
                  fill="#34A853"
                  d="M24 48c6.48 0 11.93-2.13 15.91-5.8l-7.73-6c-2.15 1.45-4.9 2.3-8.18 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.97 6.19C6.51 42.62 14.62 48 24 48z"
                />
              </svg>
              {isGoogleSubmitting ? 'Signing in with Google...' : 'Continue with Google'}
            </button>
          </form>

          {/* Ornamental Divider */}
          <div className="ornamental-divider" aria-hidden="true">
            <span className="ornament-line"></span>
            <span className="ornament-icon">✦</span>
            <span className="ornament-line"></span>
          </div>

          {/* Footer Text */}
          <div className="login-signup-footer">
            Don't have an account?{' '}
            <Link to="/register" className="signup-link">
              Sign Up
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

