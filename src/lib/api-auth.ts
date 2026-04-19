import { NextResponse } from 'next/server';

/**
 * Validate if a user role is in the list of allowed roles.
 */
export function validateRole(userRole: string, requiredRoles: string[]): boolean {
  return requiredRoles.includes(userRole);
}

/**
 * Return a standard 403 unauthorized response.
 */
export function unauthorizedResponse() {
  return NextResponse.json({ error: 'No autorizado' }, { status: 403 });
}
