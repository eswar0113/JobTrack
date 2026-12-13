import { useState } from 'react'
import {
  ArrowLeft,
  BriefcaseBusiness,
  Link2,
  LogOut,
  MapPin,
  UserRound,
} from 'lucide-react'

function initialValues(profile) {
  return {
    name: profile?.name || '',
    email: profile?.email || '',
    phone: profile?.phone || '',
    location: profile?.location || '',
    currentRole: profile?.currentRole || '',
    targetRoles: profile?.targetRoles?.join(', ') || '',
    linkedInUrl: profile?.linkedInUrl || '',
    portfolioUrl: profile?.portfolioUrl || '',
  }
}

export default function ProfileSetupPage({
  profile,
  required,
  busy,
  error,
  onCancel,
  onLogout,
  onSubmit,
}) {
  const [values, setValues] = useState(() => initialValues(profile))

  function handleChange(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    onSubmit({
      ...values,
      targetRoles: values.targetRoles
        .split(',')
        .map((role) => role.trim())
        .filter(Boolean),
    })
  }

  return (
    <main className="profile-setup-page">
      <header className="profile-page-header">
        <a className="brand" href="/" aria-label="JobTrack">
          <span className="brand-mark"><BriefcaseBusiness size={19} strokeWidth={2.2} /></span>
          <span>jobtrack<span className="brand-period">.</span></span>
        </a>
        <div className="profile-header-actions">
          {!required && (
            <button type="button" className="button button-quiet" onClick={onCancel}>
              <ArrowLeft size={15} /> Back to applications
            </button>
          )}
          <button type="button" className="button button-quiet" onClick={onLogout} disabled={busy}>
            <LogOut size={15} /> Sign out
          </button>
        </div>
      </header>

      <section className="profile-setup-card">
        <div className="profile-form-heading">
          <span className="profile-form-icon"><UserRound size={20} /></span>
          <span className="eyebrow">{required ? 'ONE LAST STEP' : 'YOUR ACCOUNT'}</span>
          <h1>{required ? 'Set up your profile' : 'Edit your profile'}</h1>
          <p>
            {required
              ? 'A few details help make your job search workspace yours.'
              : 'Keep your contact details and career goals up to date.'}
          </p>
        </div>

        <form className="profile-form" onSubmit={handleSubmit}>
          <div className="profile-form-grid">
            <label>
              Full name
              <input
                autoFocus
                name="name"
                value={values.name}
                onChange={handleChange}
                placeholder="Your name"
                maxLength={100}
                autoComplete="name"
                required
              />
            </label>
            <label>
              Account email
              <input
                type="email"
                value={values.email}
                readOnly
                autoComplete="email"
              />
            </label>
            <label>
              Phone
              <input
                name="phone"
                type="tel"
                value={values.phone}
                onChange={handleChange}
                placeholder="Your phone number"
                maxLength={30}
                autoComplete="tel"
                required
              />
            </label>
            <label>
              Location
              <span className="profile-input-icon">
                <MapPin size={14} />
                <input
                  name="location"
                  value={values.location}
                  onChange={handleChange}
                  placeholder="City, region, or remote"
                  maxLength={150}
                  autoComplete="address-level2"
                  required
                />
              </span>
            </label>
            <label>
              Current role
              <input
                name="currentRole"
                value={values.currentRole}
                onChange={handleChange}
                placeholder="e.g. Product Designer"
                maxLength={100}
                required
              />
            </label>
            <label>
              Roles you're looking for
              <input
                name="targetRoles"
                value={values.targetRoles}
                onChange={handleChange}
                placeholder="e.g. Product Designer, UX Lead"
                maxLength={1000}
                required
              />
              <small>Separate multiple roles with commas.</small>
            </label>
          </div>

          <div className="profile-links-heading">
            <Link2 size={15} />
            <span>Professional links</span>
            <small>Optional</small>
          </div>
          <div className="profile-form-grid">
            <label>
              LinkedIn profile
              <input
                type="url"
                name="linkedInUrl"
                value={values.linkedInUrl}
                onChange={handleChange}
                placeholder="https://www.linkedin.com/in/you"
                maxLength={500}
              />
            </label>
            <label>
              Portfolio or website
              <input
                type="url"
                name="portfolioUrl"
                value={values.portfolioUrl}
                onChange={handleChange}
                placeholder="https://your-site.com"
                maxLength={500}
              />
            </label>
          </div>

          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="profile-form-actions">
            {!required && <button className="button button-quiet" type="button" onClick={onCancel}>Cancel</button>}
            <button className="button button-primary" type="submit" disabled={busy}>
              {busy ? 'Saving…' : required ? 'Save profile and continue' : 'Save profile'}
            </button>
          </div>
        </form>
      </section>
      <p className="profile-private-note"><UserRound size={13} /> Your profile details are only visible to you.</p>
    </main>
  )
}
