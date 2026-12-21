import bcrypt from 'bcrypt';
import { BCRYPT_COST } from '../config/auth.js';

export const hashPassword = (password) => bcrypt.hash(password, BCRYPT_COST);

// A real hash of a random password: when an email is unknown we still compare against something,
// so "no such account" takes as long as "wrong password" and the timing gives nothing away.
const DUMMY = bcrypt.hashSync(crypto.randomUUID(), BCRYPT_COST);

export const checkPassword = (password, hash) => bcrypt.compare(password, hash ?? DUMMY).then((same) => same && Boolean(hash));
