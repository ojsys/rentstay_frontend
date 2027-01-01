import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { createElement, useState, useEffect } from 'react';
import { Mail, Lock, User, Phone, UserPlus, Home, Building2, Eye, EyeOff, Briefcase, Bed, Compass, Ticket } from 'lucide-react';
import { useForm } from 'react-hook-form';
import toast from 'react-hot-toast';
import useAuthStore from '../store/authStore';
import { internAPI } from '../services/api';
import { forgetReferral, recallReferral, rememberReferral } from '../utils/referral';

const ACCOUNT_TYPES = [
  { type: 'guest', icon: Bed, title: "I'm a Guest", sub: 'Booking a short stay', note: 'Book stays by the night — no tenancy needed' },
  { type: 'tenant', icon: Home, title: "I'm a Tenant", sub: 'Looking for a property', note: 'Browse and apply for listings' },
  { type: 'landlord', icon: Building2, title: "I'm a Landlord", sub: 'List and manage properties', note: 'Verification required for full access' },
  { type: 'agent', icon: Briefcase, title: "I'm an Agent", sub: 'Bring properties, earn commissions', note: '5% commission on each successful rental' },
  // For people who only run experiences — tours, venues, food. No property needed.
  { type: 'provider', icon: Compass, title: 'I run experiences', sub: 'Tours, venues, food & culture', note: 'Get booked by visitors staying nearby' },
];

// Accounts that can take bookings, so a referral code means something.
const HOST_TYPES = ['landlord', 'agent', 'provider'];

const Register = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [userType, setUserType] = useState(null); // No default - force user to select
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const { register: registerUser } = useAuthStore();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm();

  const inviteToken = searchParams.get('invite');
  const password = watch('password');
  const referralCode = (watch('referral_code') || '').trim();
  // null while unknown, so nothing is claimed about a code still being typed.
  const [referral, setReferral] = useState(null);

  useEffect(() => {
    setReferral(null);
    if (referralCode.length < 5) return undefined;
    let current = true;
    const timer = setTimeout(() => {
      internAPI.checkCode(referralCode)
        .then(({ data }) => current && setReferral(data))
        .catch(() => {}); // The server checks it again on submit.
    }, 400);
    return () => { current = false; clearTimeout(timer); };
  }, [referralCode]);

  // Pre-fill fields if coming from an invite link
  useEffect(() => {
    const email = searchParams.get('email');
    const firstName = searchParams.get('first_name');
    const lastName = searchParams.get('last_name');
    if (email) setValue('email', email);
    if (firstName) setValue('first_name', firstName);
    if (lastName) setValue('last_name', lastName);
    const ref = searchParams.get('ref');
    if (ref) rememberReferral(ref);
    const savedRef = ref || recallReferral();
    if (savedRef) setValue('referral_code', savedRef);
    if (inviteToken) setUserType('tenant');
    // "List your experience" links arrive with the type already chosen.
    else if (ACCOUNT_TYPES.some(t => t.type === searchParams.get('type'))) setUserType(searchParams.get('type'));
  }, []);  // eslint-disable-line react-hooks/exhaustive-deps

  const onSubmit = async (data) => {
    // Validate user type is selected
    if (!userType) {
      toast.error('Please select your account type to continue');
      return;
    }

    setIsLoading(true);
    try {
      // Ensure user_type is included in the data
      const registrationData = {
        ...data,
        user_type: userType
      };

      const result = await registerUser(registrationData);
      if (result.success) {
        toast.success('Account created successfully!');
        forgetReferral();
        if (inviteToken) {
          navigate(`/invite/${inviteToken}`);
        } else if (userType === 'agent') {
          navigate('/agent/dashboard/home');
        } else if (userType === 'provider') {
          // Business details are asked for there, not in this form.
          navigate('/experiences/provider');
        } else {
          navigate('/dashboard');
        }
      } else {
        const errorMsg = result.error?.email?.[0] || result.error?.referral_code?.[0] || result.error?.detail || 'Registration failed';
        toast.error(errorMsg);
      }
    } catch (error) {
      toast.error('An error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-[80vh] flex items-center justify-center bg-gray-50 py-6 sm:py-12">
      <div className="container-custom">
        <div className="max-w-2xl mx-auto">
          <div className="card">
            <div className="text-center mb-6 sm:mb-8">
              <h1 className="text-2xl sm:text-3xl font-display font-bold text-dark-900 mb-2">
                Create Your Account
              </h1>
              <p className="text-dark-600">Join RentStay and find your perfect home</p>
            </div>

            {/* User Type Selection */}
            <div className="mb-8">
              <label className="label text-center block mb-3">
                Select Account Type <span className="text-red-500">*</span>
              </label>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {ACCOUNT_TYPES.map(({ type, icon, title, sub, note }) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setUserType(type)}
                  className={`flex sm:flex-col items-center sm:items-stretch gap-3 sm:gap-0 p-4 rounded-xl border-2 transition-all text-left ${
                    userType === type
                      ? 'border-primary bg-primary-50 shadow-md'
                      : userType === null
                      ? 'border-gray-300 hover:border-primary-300 bg-white'
                      : 'border-gray-200 hover:border-primary-200 bg-gray-50'
                  }`}
                >
                  {createElement(icon, { size: 28, className: `shrink-0 sm:mx-auto sm:mb-2 ${userType === type ? 'text-primary' : 'text-dark-400'}` })}
                  <div className="min-w-0">
                    <h3 className="font-semibold text-dark-900 text-sm">{title}</h3>
                    <p className="text-xs text-dark-600 mt-0.5 sm:mt-1">{sub}</p>
                    <p className="text-xs text-dark-400 mt-0.5 sm:mt-1">{note}</p>
                  </div>
                </button>
              ))}
              </div>
              {userType === null && (
                <p className="text-sm text-amber-600 text-center mt-2 flex items-center justify-center gap-1">
                  <span className="font-semibold">⚠️</span>
                  Please select your account type to continue
                </p>
              )}
            </div>

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">

              {/* Name Fields */}
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="label">First Name</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-dark-400" size={20} />
                    <input
                      type="text"
                      {...register('first_name', { required: 'First name is required' })}
                      className="input pl-10"
                      placeholder="John"
                    />
                  </div>
                  {errors.first_name && (
                    <p className="text-red-500 text-sm mt-1">{errors.first_name.message}</p>
                  )}
                </div>

                <div>
                  <label className="label">Last Name</label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 transform -translate-y-1/2 text-dark-400" size={20} />
                    <input
                      type="text"
                      {...register('last_name', { required: 'Last name is required' })}
                      className="input pl-10"
                      placeholder="Doe"
                    />
                  </div>
                  {errors.last_name && (
                    <p className="text-red-500 text-sm mt-1">{errors.last_name.message}</p>
                  )}
                </div>
              </div>

              {/* Email */}
              <div>
                <label className="label">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 transform -translate-y-1/2 text-dark-400" size={20} />
                  <input
                    type="email"
                    {...register('email', {
                      required: 'Email is required',
                      pattern: {
                        value: /^[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}$/i,
                        message: 'Invalid email address'
                      }
                    })}
                    className="input pl-10"
                    placeholder="john.doe@example.com"
                  />
                </div>
                {errors.email && (
                  <p className="text-red-500 text-sm mt-1">{errors.email.message}</p>
                )}
              </div>

              {/* Phone */}
              <div>
                <label className="label">Phone Number</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-dark-400" size={20} />
                  <input
                    type="tel"
                    {...register('phone_number', {
                      pattern: {
                        value: /^[0-9+()-\s]+$/,
                        message: 'Invalid phone number'
                      }
                    })}
                    className="input pl-10"
                    placeholder="+234 XXX XXX XXXX"
                  />
                </div>
                {errors.phone_number && (
                  <p className="text-red-500 text-sm mt-1">{errors.phone_number.message}</p>
                )}
              </div>

              {/* Password */}
              <div>
                <label className="label">Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-dark-400" size={20} />
                  <input
                    type={showPassword ? 'text' : 'password'}
                    {...register('password', {
                      required: 'Password is required',
                      minLength: {
                        value: 8,
                        message: 'Password must be at least 8 characters'
                      }
                    })}
                    className="input pl-10 pr-10"
                    placeholder="Minimum 8 characters"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-dark-400 hover:text-dark-600"
                  >
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-red-500 text-sm mt-1">{errors.password.message}</p>
                )}
              </div>

              {/* Confirm Password */}
              <div>
                <label className="label">Confirm Password</label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 transform -translate-y-1/2 text-dark-400" size={20} />
                  <input
                    type={showConfirmPassword ? 'text' : 'password'}
                    {...register('password_confirm', {
                      required: 'Please confirm your password',
                      validate: value => value === password || 'Passwords do not match'
                    })}
                    className="input pl-10 pr-10"
                    placeholder="Re-enter password"
                  />
                  <button
                    type="button"
                    onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-dark-400 hover:text-dark-600"
                  >
                    {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                {errors.password_confirm && (
                  <p className="text-red-500 text-sm mt-1">{errors.password_confirm.message}</p>
                )}
              </div>

              {/* Referral code: for hosts, or anyone who arrived with one */}
              {(HOST_TYPES.includes(userType) || referralCode) && (
                <div>
                  <label className="label" htmlFor="referral_code">Referral code (optional)</label>
                  <div className="relative">
                    <Ticket className="absolute left-3 top-1/2 transform -translate-y-1/2 text-dark-400" size={20} />
                    <input
                      id="referral_code"
                      type="text"
                      autoCapitalize="characters"
                      autoComplete="off"
                      {...register('referral_code')}
                      className="input pl-10 uppercase"
                    />
                  </div>
                  {referral?.valid && (
                    <p className="text-emerald-700 text-sm mt-1">Referred by {referral.referred_by}</p>
                  )}
                  {referral && !referral.valid && (
                    <p className="text-red-500 text-sm mt-1">We don't recognise this code. Check it, or clear the field to continue.</p>
                  )}
                </div>
              )}

              {/* Submit Button */}
              <button
                type="submit"
                disabled={isLoading}
                className="btn btn-primary btn-lg w-full"
              >
                {isLoading ? (
                  <span>Creating account...</span>
                ) : (
                  <>
                    <UserPlus size={20} />
                    <span>Create Account</span>
                  </>
                )}
              </button>
            </form>

            {/* Login Link */}
            <div className="mt-6 text-center">
              <p className="text-dark-600">
                Already have an account?{' '}
                <Link to="/login" className="text-primary hover:text-primary-600 font-semibold">
                  Login here
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};

export default Register;
