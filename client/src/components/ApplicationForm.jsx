import { useRef, useState } from 'react'
import { X } from 'lucide-react'
import {
  filterSavedApplicationSuggestions,
  getSavedApplicationSuggestions,
  toApplicationPayload,
  toLocalDateTimeInput,
} from '../utils/applicationForm.js'

const statuses = ['Applied', 'Interview', 'Selected', 'Rejected']
const sources = ['LinkedIn', 'Naukri', 'Indeed', 'Company Website', 'Other']

function SuggestionField({
  id,
  label,
  name,
  value,
  options,
  placeholder,
  maxLength,
  required,
  autoFocus,
  onChange,
}) {
  const inputRef = useRef(null)
  const [open, setOpen] = useState(false)
  const [activeIndex, setActiveIndex] = useState(-1)
  const listId = `${id}-suggestions`
  const matches = filterSavedApplicationSuggestions(options, value)

  function selectSuggestion(suggestion) {
    onChange(name, suggestion)
    setOpen(false)
    setActiveIndex(-1)
    inputRef.current?.focus()
  }

  function handleKeyDown(event) {
    if (event.key === 'ArrowDown' && matches.length) {
      event.preventDefault()
      setOpen(true)
      setActiveIndex((current) => current < 0 ? 0 : Math.min(current + 1, matches.length - 1))
    } else if (event.key === 'ArrowUp' && matches.length) {
      event.preventDefault()
      setOpen(true)
      setActiveIndex((current) => current <= 0 ? matches.length - 1 : current - 1)
    } else if (event.key === 'Enter' && open && activeIndex >= 0) {
      event.preventDefault()
      selectSuggestion(matches[activeIndex])
    } else if (event.key === 'Escape') {
      setOpen(false)
      setActiveIndex(-1)
    }
  }

  return (
    <div className="suggestion-field">
      <label htmlFor={id}>{label}</label>
      <div className="suggestion-input-wrap">
        <input
          ref={inputRef}
          id={id}
          autoFocus={autoFocus}
          name={name}
          value={value}
          onChange={(event) => {
            onChange(name, event.target.value)
            setActiveIndex(-1)
            setOpen(true)
          }}
          onFocus={() => setOpen(true)}
          onBlur={(event) => {
            if (!event.currentTarget.parentElement?.contains(event.relatedTarget)) {
              setOpen(false)
              setActiveIndex(-1)
            }
          }}
          onKeyDown={handleKeyDown}
          placeholder={placeholder}
          maxLength={maxLength}
          required={required}
          role="combobox"
          aria-autocomplete="list"
          aria-expanded={open && options.length > 0}
          aria-controls={listId}
          aria-activedescendant={activeIndex >= 0 ? `${id}-option-${activeIndex}` : undefined}
        />
        {open && options.length > 0 && (
          <div
            className="suggestion-list"
            id={listId}
            role="listbox"
            aria-label={`${label} suggestions`}
          >
            {matches.length ? matches.map((suggestion, index) => (
              <button
                className="suggestion-option"
                id={`${id}-option-${index}`}
                key={suggestion}
                type="button"
                role="option"
                aria-selected={activeIndex === index}
                onMouseDown={(event) => event.preventDefault()}
                onMouseEnter={() => setActiveIndex(index)}
                onClick={() => selectSuggestion(suggestion)}
              >
                {suggestion}
              </button>
            )) : (
              <p className="suggestion-empty" role="status">
                No matching saved values. You can enter a new one.
              </p>
            )}
          </div>
        )}
      </div>
    </div>
  )
}

function getInitialValues(application) {
  return {
    companyName: application?.companyName || '',
    role: application?.role || '',
    location: application?.location || '',
    applicationDate: toLocalDateTimeInput(application?.applicationDate || new Date()),
    status: application?.status || 'Applied',
    notes: application?.notes || '',
    source: application?.source || 'Other',
    jobUrl: application?.jobUrl || '',
    interviewDate: toLocalDateTimeInput(application?.interviewDate),
    interviewDetails: application?.interviewDetails || '',
    followUpDate: toLocalDateTimeInput(application?.followUpDate),
  }
}

export default function ApplicationForm({
  application,
  savedSuggestions = { companyNames: [], roles: [], locations: [] },
  suggestionsLoading = false,
  suggestionsError = '',
  saving,
  error,
  onClose,
  onSubmit,
}) {
  const [values, setValues] = useState(() => getInitialValues(application))
  const suggestionOptions = {
    companyName: getSavedApplicationSuggestions(savedSuggestions.companyNames, application?.companyName),
    role: getSavedApplicationSuggestions(savedSuggestions.roles, application?.role),
    location: getSavedApplicationSuggestions(savedSuggestions.locations, application?.location),
  }
  const hasSavedSuggestions = Object.values(savedSuggestions).some((items) => items.length > 0)

  function handleSuggestionChange(name, value) {
    setValues((current) => ({ ...current, [name]: value }))
  }

  function handleChange(event) {
    const { name, value } = event.target
    setValues((current) => ({ ...current, [name]: value }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    onSubmit(toApplicationPayload(values))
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
          <SuggestionField
            id="company-name"
            label="Company"
            name="companyName"
            value={values.companyName}
            options={suggestionOptions.companyName}
            placeholder="e.g. Linear"
            maxLength={100}
            required
            autoFocus
            onChange={handleSuggestionChange}
          />
          <SuggestionField
            id="application-role"
            label="Role"
            name="role"
            value={values.role}
            options={suggestionOptions.role}
            placeholder="e.g. Product Designer"
            maxLength={100}
            required
            onChange={handleSuggestionChange}
          />
          <SuggestionField
            id="application-location"
            label="Location"
            name="location"
            value={values.location}
            options={suggestionOptions.location}
            placeholder="e.g. New York, NY or Remote"
            maxLength={150}
            required
            onChange={handleSuggestionChange}
          />
          {suggestionsLoading ? (
            <p className="application-suggestion-note" role="status">Loading your saved suggestions...</p>
          ) : suggestionsError ? (
            <p className="application-suggestion-note" role="alert">{suggestionsError}</p>
          ) : hasSavedSuggestions ? (
            <p className="application-suggestion-note">
              Choose a saved suggestion or type a new value.
            </p>
          ) : (
            <p className="application-suggestion-note">
              No saved suggestions yet. Your entries can be suggested next time.
            </p>
          )}
          <div className="form-row">
            <label>
              Date and time applied
              <input
                type="datetime-local"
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
          <div className="form-row">
            <label>
              Found on
              <select name="source" value={values.source} onChange={handleChange}>
                {sources.map((source) => <option key={source}>{source}</option>)}
              </select>
            </label>
            <label>
              Job posting URL <span className="optional-label">Optional</span>
              <input
                type="url"
                name="jobUrl"
                value={values.jobUrl}
                onChange={handleChange}
                placeholder="https://company.com/jobs/..."
                maxLength={2000}
              />
            </label>
          </div>
          <div className="form-row">
            <label>
              Interview date <span className="optional-label">Optional</span>
              <input
                type="datetime-local"
                name="interviewDate"
                value={values.interviewDate}
                onChange={handleChange}
              />
            </label>
            <label>
              Follow-up date <span className="optional-label">Optional</span>
              <input
                type="datetime-local"
                name="followUpDate"
                value={values.followUpDate}
                onChange={handleChange}
              />
            </label>
          </div>
          <label>
            Interview details <span className="optional-label">Optional</span>
            <textarea
              name="interviewDetails"
              value={values.interviewDetails}
              onChange={handleChange}
              placeholder="Round, interviewer, meeting link, or preparation notes..."
              maxLength={2000}
              rows={2}
            />
          </label>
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
