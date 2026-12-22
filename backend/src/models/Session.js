// One row per refresh token. A login starts a family; every refresh retires the row it used and adds
// a new one to the same family. Only a hash of the token is stored: a stolen database copy cannot log
// anybody in. Rows delete themselves when they expire (TTL index).
import mongoose from 'mongoose';

const sessionSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    family: { type: String, required: true, index: true },
    tokenHash: { type: String, required: true, unique: true },
    expiresAt: { type: Date, required: true, index: { expires: 0 } },
    familyStart: { type: Date }, // when this login began; rows from before this field have none
    // Set on every row of a family when it is ended, the used-up ones too: a refresh under way sees it.
    ended: { type: Boolean },
    // Set when the token was used up (reason 'rotated') or the whole family ended ('logout', 'reuse', ...).
    revokedAt: { type: Date, default: null },
    reason: { type: String, enum: ['rotated', 'logout', 'reuse', 'password', 'suspended', 'expired'], default: undefined },
  },
  { timestamps: true, strict: 'throw' },
);

export const Session = mongoose.models.Session ?? mongoose.model('Session', sessionSchema);
