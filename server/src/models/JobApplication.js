import mongoose from 'mongoose'

export const APPLICATION_STATUSES = [
  'Applied',
  'Interview',
  'Selected',
  'Rejected',
]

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
  },
  { timestamps: true },
)

export default mongoose.model('JobApplication', jobApplicationSchema)
