import mongoose from 'mongoose'

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: [true, 'Email is required.'],
      trim: true,
      lowercase: true,
      unique: true,
      maxlength: [254, 'Email cannot exceed 254 characters.'],
      match: [/^[^\s@]+@[^\s@]+\.[^\s@]+$/, 'Enter a valid email address.'],
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    name: {
      type: String,
      trim: true,
      maxlength: [100, 'Name cannot exceed 100 characters.'],
      default: '',
    },
    phone: {
      type: String,
      trim: true,
      maxlength: [30, 'Phone number cannot exceed 30 characters.'],
      default: '',
    },
    location: {
      type: String,
      trim: true,
      maxlength: [150, 'Location cannot exceed 150 characters.'],
      default: '',
    },
    currentRole: {
      type: String,
      trim: true,
      maxlength: [100, 'Current role cannot exceed 100 characters.'],
      default: '',
    },
    targetRoles: {
      type: [
        {
          type: String,
          trim: true,
          maxlength: [100, 'Target roles cannot exceed 100 characters each.'],
        },
      ],
      default: [],
      validate: {
        validator: (roles) => roles.length <= 10,
        message: 'You can add up to 10 target roles.',
      },
    },
    linkedInUrl: {
      type: String,
      trim: true,
      maxlength: [500, 'LinkedIn URL cannot exceed 500 characters.'],
      match: [
        /^(?:https:\/\/([a-z0-9-]+\.)?linkedin\.com\/.+)?$/i,
        'Enter a valid LinkedIn URL starting with https://.',
      ],
      default: '',
    },
    portfolioUrl: {
      type: String,
      trim: true,
      maxlength: [500, 'Portfolio URL cannot exceed 500 characters.'],
      match: [/^(?:https:\/\/[^\s]+)?$/i, 'Enter a valid HTTPS portfolio URL.'],
      default: '',
    },
  },
  { timestamps: true },
)

export default mongoose.model('User', userSchema)
