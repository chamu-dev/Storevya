
import { useState } from 'react'
import './App.css'
import Dashboard from './Dashboard'
import Storefront from './Storefront'
import Marketplace from './Marketplace'
import HomePage from './HomePage'
import CustomerDashboard from './CustomerDashboard'
import AdminDashboard from './AdminDashboard'

const translations = {
  en: {
    tagline: 'Your Business. Your Digital Store.',
    welcome: 'Welcome Back!',
    create: 'Create Your Account',
    loginDesc: 'Sign in to manage your online store.',
    registerDesc: 'Join Storevya and start your online business.',
    fullName: 'Full Name',
    email: 'Email Address',
    storeName: 'Store Name',
    password: 'Password',
    enterName: 'Enter your full name',
    enterEmail: 'Enter your email',
    enterStore: 'Enter your store name',
    enterPassword: 'Enter your password',
    customer: 'Customer',
    seller: 'Seller',
    accountType: 'Choose Account Type',
    language: 'Choose Language',
    wait: 'Please wait...',
    createButton: 'Create Account',
    signIn: 'Sign In',
    already: 'Already have an account? ',
    noAccount: "Don't have an account? ",
    success: 'Account created successfully! Please sign in.',
    invalid: 'Something went wrong'
  },
  si: {
    tagline: 'ඔබේ ව්‍යාපාරය. ඔබේ ඩිජිටල් වෙළඳසැල.',
    welcome: 'නැවතත් සාදරයෙන් පිළිගනිමු!',
    create: 'ගිණුමක් සාදන්න',
    loginDesc: 'ඔබේ Online Store එක කළමනාකරණය කිරීමට ඇතුළු වන්න.',
    registerDesc: 'Storevya සමඟ එක්ව ඔබේ Online Business එක ආරම්භ කරන්න.',
    fullName: 'සම්පූර්ණ නම',
    email: 'විද්‍යුත් තැපැල් ලිපිනය',
    storeName: 'වෙළඳසැලේ නම',
    password: 'මුරපදය',
    enterName: 'ඔබේ සම්පූර්ණ නම ඇතුළත් කරන්න',
    enterEmail: 'Email ලිපිනය ඇතුළත් කරන්න',
    enterStore: 'වෙළඳසැලේ නම ඇතුළත් කරන්න',
    enterPassword: 'මුරපදය ඇතුළත් කරන්න',
    customer: 'පාරිභෝගික',
    seller: 'විකුණුම්කරු',
    accountType: 'ගිණුම් වර්ගය තෝරන්න',
    language: 'භාෂාව තෝරන්න',
    wait: 'කරුණාකර රැඳී සිටින්න...',
    createButton: 'ගිණුම සාදන්න',
    signIn: 'ඇතුළු වන්න',
    already: 'දැනටමත් ගිණුමක් තිබේද? ',
    noAccount: 'ගිණුමක් නැද්ද? ',
    success: 'ගිණුම සාර්ථකව සාදන ලදී! දැන් ඇතුළු වන්න.',
    invalid: 'දෝෂයක් සිදුවිය.'
  },
  ta: {
    tagline: 'உங்கள் வணிகம். உங்கள் டிஜிட்டல் கடை.',
    welcome: 'மீண்டும் வரவேற்கிறோம்!',
    create: 'கணக்கை உருவாக்கவும்',
    loginDesc: 'உங்கள் இணையக் கடையை நிர்வகிக்க உள்நுழையவும்.',
    registerDesc: 'Storevya உடன் இணைந்து உங்கள் வணிகத்தைத் தொடங்குங்கள்.',
    fullName: 'முழுப் பெயர்',
    email: 'மின்னஞ்சல் முகவரி',
    storeName: 'கடை பெயர்',
    password: 'கடவுச்சொல்',
    enterName: 'உங்கள் முழுப் பெயரை உள்ளிடவும்',
    enterEmail: 'மின்னஞ்சலை உள்ளிடவும்',
    enterStore: 'கடை பெயரை உள்ளிடவும்',
    enterPassword: 'கடவுச்சொல்லை உள்ளிடவும்',
    customer: 'வாடிக்கையாளர்',
    seller: 'விற்பனையாளர்',
    accountType: 'கணக்கு வகையைத் தேர்ந்தெடுக்கவும்',
    language: 'மொழியைத் தேர்ந்தெடுக்கவும்',
    wait: 'தயவுசெய்து காத்திருக்கவும்...',
    createButton: 'கணக்கை உருவாக்கவும்',
    signIn: 'உள்நுழையவும்',
    already: 'ஏற்கனவே கணக்கு உள்ளதா? ',
    noAccount: 'கணக்கு இல்லையா? ',
    success: 'கணக்கு வெற்றிகரமாக உருவாக்கப்பட்டது! உள்நுழையவும்.',
    invalid: 'ஏதோ தவறு ஏற்பட்டது.'
  }
}

function App() {
  const [isRegister, setIsRegister] = useState(false)

  const [user, setUser] = useState(() => {
    const savedUser = localStorage.getItem('storevya_user')
    const token = localStorage.getItem('storevya_token')

    if (savedUser && token) {
      try {
        return JSON.parse(savedUser)
      } catch {
        localStorage.removeItem('storevya_user')
        localStorage.removeItem('storevya_token')
      }
    }

    return null
  })

  const [activeView, setActiveView] = useState('dashboard')
  const [publicView, setPublicView] = useState('home')

  const [fullName, setFullName] = useState('')
  const [email, setEmail] = useState('')
  const [storeName, setStoreName] = useState('')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState('customer')

  const [language, setLanguage] = useState(
    () => localStorage.getItem('storevya_language') || 'en'
  )

  const [message, setMessage] = useState('')
  const [isLoading, setIsLoading] = useState(false)

  const t = translations[language] || translations.en

  const params = new URLSearchParams(window.location.search)
  const storeId = Number(params.get('store'))
  const publicStoreName = params.get('name') || 'Storevya Store'

  const openLogin = () => {
    setIsRegister(false)
    setPublicView('auth')
    setMessage('')
  }

  const openRegister = (accountType = 'customer') => {
    setIsRegister(true)
    setRole(accountType)
    setPublicView('auth')
    setMessage('')
    setPassword('')
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    setMessage('')
    setIsLoading(true)

    const endpoint = isRegister
      ? 'http://localhost:5000/api/auth/register'
      : 'http://localhost:5000/api/auth/login'

    const requestData = isRegister
      ? {
          full_name: fullName,
          email,
          password,
          store_name: role === 'seller' ? storeName : '',
          role,
          language
        }
      : { email, password }

    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(requestData)
      })

      const data = await response.json()

      if (!response.ok) {
        throw new Error(data.message || t.invalid)
      }

      if (isRegister) {
        setMessage(t.success)
        setIsRegister(false)
        setPassword('')
      } else {
        const loggedInUser = {
          ...data.user,
          language: data.user.language || 'en'
        }

        localStorage.setItem('storevya_token', data.token)
        localStorage.setItem('storevya_user', JSON.stringify(loggedInUser))
        localStorage.setItem('storevya_language', loggedInUser.language)

        setLanguage(loggedInUser.language)
        setUser(loggedInUser)
        setActiveView('dashboard')
      }
    } catch (error) {
      setMessage(error.message || 'Unable to connect to server.')
    } finally {
      setIsLoading(false)
    }
  }

  const handleLogout = () => {
    localStorage.removeItem('storevya_token')
    localStorage.removeItem('storevya_user')

    setUser(null)
    setActiveView('dashboard')
    setPublicView('home')
    setMessage('')
    setPassword('')
  }

  // Public seller storefront
  if (params.has('store')) {
    if (!Number.isInteger(storeId) || storeId <= 0) {
      return <p>Invalid store link.</p>
    }

    return (
      <Storefront
        sellerId={storeId}
        storeName={publicStoreName}
      />
    )
  }

  // Logged-in account navigation
  if (user) {
   // Admin account
if (user.role === 'admin') {
  return (
    <AdminDashboard
      user={user}
      onLogout={handleLogout}
    />
  )
}

    // Seller account
    if (user.role === 'seller') {
      if (activeView === 'marketplace') {
        return (
          <Marketplace
            user={user}
            onBackToDashboard={() => setActiveView('dashboard')}
            onLogout={handleLogout}
          />
        )
      }

      return (
        <Dashboard
          user={user}
          onLogout={handleLogout}
          onOpenMarketplace={() => setActiveView('marketplace')}
          onUserUpdate={(updatedUser) => {
            const updatedUserData = {
              ...updatedUser,
              language: updatedUser.language || user.language || 'en'
            }

            localStorage.setItem(
              'storevya_user',
              JSON.stringify(updatedUserData)
            )

            setUser(updatedUserData)
          }}
        />
      )
    }

    // Customer account
if (user.role === 'customer') {
  if (activeView === 'marketplace') {
    return (
      <Marketplace
        user={user}
        onBackToDashboard={() => setActiveView('dashboard')}
        onLogout={handleLogout}
      />
    )
  }

  return (
    <CustomerDashboard
      user={user}
      onLogout={handleLogout}
      onOpenMarketplace={() => setActiveView('marketplace')}
      onUserUpdate={(updatedUser) => {
        const updatedUserData = {
          ...updatedUser,
          language: updatedUser.language || user.language || 'en'
        }

        localStorage.setItem(
          'storevya_user',
          JSON.stringify(updatedUserData)
        )

        setUser(updatedUserData)
      }}
    />
  )
}

    return <p>Invalid account role. Please contact support.</p>
  }

  // Public Homepage
  if (publicView === 'home') {
    return (
      <HomePage
        onLogin={openLogin}
        onRegister={openRegister}
        onExplore={() => setPublicView('marketplace')}
      />
    )
  }

  // Guest Marketplace
  if (publicView === 'marketplace') {
    return (
      <Marketplace
        user={null}
        onLogin={openLogin}
        onRegister={openRegister}
        onBackHome={() => setPublicView('home')}
      />
    )
  }

  // Login and registration
  return (
    <div className="app">
      <div className="login-card">
        <h1>Storevya</h1>
        <p className="tagline">{t.tagline}</p>

        <label>{t.language}</label>
        <select
          value={language}
          onChange={(e) => {
            setLanguage(e.target.value)
            localStorage.setItem('storevya_language', e.target.value)
            setMessage('')
          }}
        >
          <option value="en">English</option>
          <option value="si">සිංහල (Sinhala)</option>
          <option value="ta">தமிழ் (Tamil)</option>
        </select>

        <h2>{isRegister ? t.create : t.welcome}</h2>

        <p className="description">
          {isRegister ? t.registerDesc : t.loginDesc}
        </p>

        <form onSubmit={handleSubmit}>
          {isRegister && (
            <>
              <label>{t.fullName}</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder={t.enterName}
                required
              />

              <label>{t.accountType}</label>
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                required
              >
                <option value="customer">{t.customer}</option>
                <option value="seller">{t.seller}</option>
              </select>

              {role === 'seller' && (
                <>
                  <label>{t.storeName}</label>
                  <input
                    type="text"
                    value={storeName}
                    onChange={(e) => setStoreName(e.target.value)}
                    placeholder={t.enterStore}
                    required
                  />
                </>
              )}
            </>
          )}

          <label>{t.email}</label>
          <input
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder={t.enterEmail}
            required
          />

          <label>{t.password}</label>
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder={t.enterPassword}
            minLength={8}
            required
          />

          <button type="submit" disabled={isLoading}>
            {isLoading
              ? t.wait
              : isRegister
                ? t.createButton
                : t.signIn}
          </button>
        </form>

        {message && <p className="description">{message}</p>}

        <p className="register-text">
          {isRegister ? t.already : t.noAccount}

          <a
            href="#"
            onClick={(e) => {
              e.preventDefault()
              setIsRegister(!isRegister)
              setMessage('')
              setPassword('')
            }}
          >
            {isRegister ? t.signIn : t.createButton}
          </a>
        </p>

        <button
          type="button"
          onClick={() => setPublicView('home')}
        >
          Back to Home
        </button>
      </div>
    </div>
  )
}

export default App
