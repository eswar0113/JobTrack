import { useState } from 'react'
import { X } from 'lucide-react'

const statuses = ['Applied', 'Interview', 'Selected', 'Rejected']

function localDateValue(value) {
  if (!value) return new Date().toISOString().slice(0, 10)
  return new Date(value).toISOString().slice(0, 10)
}

function getInitialValues(application) {
  return {
    companyName: application?.companyName || '',
    role: application?.role || '',
    location: application?.location || '',
    applicationDate: localDateValue(application?.applicationDate),
    status: application?.status || 'Applied',
    notes: application?.notes || '',
  }
}

export default function ApplicationForm({
  application,
  saving,
  error,
  onClose,
  onSubmit,
}) {
  const [values, setValues] = useState(() => getInitialValues(application))

  function handleChange(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    onSubmit(values)
  }

  return (
    <div className="modal-backdrop" onMouseDown={(event) => {
      if (event.target === event.currentTarget && !saving) onClose()
    }}>
      <section
        className="application-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="form-title"
      >
        <div className="modal-heading">
          <div>
            <span className="eyebrow">{application ? 'APPLICATION DETAILS' : 'NEW OPPORTUNITY'}</span>
            <h2 id="form-title">{application ? 'Edit application' : 'Add an application'}</h2>
            <p>Keep the important details in one place.</p>
          </div>
          <button className="icon-button" type="button" onClick={onClose} aria-label="Close form" disabled={saving}>
            <X size={19} />
          </button>
        </div>

        <form className="application-form" onSubmit={handleSubmit}>
          <label>
            Company
            <input
              autoFocus
              name="companyName"
              value={values.companyName}
              onChange={handleChange}
              placeholder="e.g. Linear"
              maxLength={100}
              required
            />
          </label>
          <label>
            Role
            <input
              name="role"
              value={values.role}
              onChange={handleChange}
              placeholder="e.g. Product Designer"
              maxLength={100}
              required
            />
          </label>
          <label>
            Location
            <input
              name="location"
              value={values.location}
              onChange={handleChange}
              placeholder="e.g. New York, NY or Remote"
              maxLength={150}
              required
            />
          </label>
          <div className="form-row">
            <label>
              Date applied
              <input
                type="date"
                name="applicationDate"
                value={values.applicationDate}
                onChange={handleChange}
                required
              />
            </label>
            <label>
              Status
              <select name="status" value={values.status} onChange={handleChange}>
                {statuses.map((status) => <option key={status}>{status}</option>)}
              </select>
            </label>
          </div>
          <label>
            Notes <span className="optional-label">Optional</span>
            <textarea
              name="notes"
              value={values.notes}
              onChange={handleChange}
              placeholder="Add a contact, interview notes, or a follow-up reminder..."
              maxLength={2000}
              rows={4}
            />
          </label>
          {error && <p className="form-error" role="alert">{error}</p>}
          <div className="form-actions">
            <button type="button" className="button button-quiet" onClick={onClose} disabled={saving}>
              Cancel
            </button>
            <button type="submit" className="button button-primary" disabled={saving}>
              {saving ? 'Saving…' : application ? 'Save changes' : 'Save application'}
            </button>
          </div>
        </form>
      </section>
    </div>
  )
}
