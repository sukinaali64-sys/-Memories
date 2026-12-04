/**
 * Security Rule Verification Spec for MEMORIES Multi-User RBAC, Governance, Music, Appearance & Novels.
 * Defines expected outcomes for the 12 adversarial payloads in security_spec.md.
 */

export interface RuleTestCase {
  id: number;
  name: string;
  collection: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  auth: { uid: string; email: string; email_verified: boolean } | null;
  expected: 'PERMISSION_DENIED' | 'ALLOWED';
}

export const DIRTY_DOZEN_CASES: RuleTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated Create Novel',
    collection: 'novels',
    operation: 'create',
    auth: null,
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'User Privilege Escalation to Owner',
    collection: 'users',
    operation: 'update',
    auth: { uid: 'user_123', email: 'visitor@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Self-Unban Bypass',
    collection: 'users',
    operation: 'update',
    auth: { uid: 'user_banned', email: 'banned@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Banned User Content Write',
    collection: 'user_posts',
    operation: 'create',
    auth: { uid: 'user_banned', email: 'banned@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Cross-User Post Edit / Delete',
    collection: 'user_posts',
    operation: 'delete',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Private Content / PII Email Snooping',
    collection: 'users/user_b/private',
    operation: 'get',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Regular User Global Site Appearance Tamper',
    collection: 'site_settings',
    operation: 'update',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Governance Quota & File Size Bypass',
    collection: 'user_photos',
    operation: 'create',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Governance Customization Policy Bypass',
    collection: 'users',
    operation: 'update',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Admin Self-Escalation',
    collection: 'admins',
    operation: 'create',
    auth: { uid: 'attacker_uid', email: 'attacker@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Unverified Email Spoof',
    collection: 'users',
    operation: 'create',
    auth: { uid: 'spoof_uid', email: 'spoof@example.com', email_verified: false },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Owner Impersonation & Timestamp Forgery',
    collection: 'user_posts',
    operation: 'create',
    auth: { uid: 'user_a', email: 'a@example.com', email_verified: true },
    expected: 'PERMISSION_DENIED',
  },
];
