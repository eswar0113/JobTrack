import mongoose from 'mongoose'

export const APPLICATION_STATUSES = [
  'Applied',
  'Interview',
  'Selected',
  'Rejected',
]

export const APPLICATION_SOURCES = [
  'LinkedIn',
  'Naukri',
  'Indeed',
  'Company Website',
  'Other',
]

const activitySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: [
        'created',
        'status_changed',
        'interview_updated',
        'follow_up_updated',
        'note_added',
      ],
      required: true,
    },
    fromStatus: {
      type: String,
      enum: APPLICATION_STATUSES,
    },
    toStatus: {
      type: String,
      enum: APPLICATION_STATUSES,
    },
    note: {
      type: String,
      trim: true,
      maxlength: [1000, 'Activity note cannot exceed 1000 characters.'],
      default: '',
    },
    at: {
      type: Date,
      default: Date.now,
      required: true,
    },
  },
  { _id: true },
)

const jobApplicationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
      index: true,
    },
    companyName: {
      type: String,
      required: [true, 'Company name is required.'],
      trim: true,
      maxlength: [100, 'Company name cannot exceed 100 characters.'],
    },
    role: {
      type: String,
      required: [true, 'Job role is required.'],
      trim: true,
      maxlength: [100, 'Job role cannot exceed 100 characters.'],
    },
    location: {
      type: String,
      required: [true, 'Location is required.'],
      trim: true,
      maxlength: [150, 'Location cannot exceed 150 characters.'],
    },
    applicationDate: {
      type: Date,
      required: true,
      default: Date.now,
    },
    status: {
      type: String,
      enum: {
        values: APPLICATION_STATUSES,
        message: 'Status must be Applied, Interview, Selected, or Rejected.',
      },
      default: 'Applied',
    },
    notes: {
      type: String,
      trim: true,
      maxlength: [2000, 'Notes cannot exceed 2000 characters.'],
      default: '',
    },
    source: {
      type: String,
      enum: {
        values: APPLICATION_SOURCES,
        message: 'Select a supported application source.',
      },
      default: 'Other',
    },
    jobUrl: {
      type: String,
      trim: true,
      maxlength: [2000, 'Job URL cannot exceed 2000 characters.'],
      validate: {
        validator(value) {
          if (!value) return true
          try {
            const url = new URL(value)
            return url.protocol === 'https:' || url.protocol === 'http:'
          } catch {
            return false
          }
        },
        message: 'Job URL must be a valid HTTP or HTTPS URL.',
      },
      default: '',
    },
    interviewDate: {
      type: Date,
    },
    interviewDetails: {
      type: String,
      trim: true,
      maxlength: [2000, 'Interview details cannot exceed 2000 characters.'],
      default: '',
    },
    followUpDate: {
      type: Date,
    },
    activity: {
      type: [activitySchema],
      default: [],
    },
  },
  { timestamps: true },
)

export default mongoose.model('JobApplication', jobApplicationSchema)
