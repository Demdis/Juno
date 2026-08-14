import { createAccessControl } from 'better-auth/plugins/access';
import { adminAc, defaultStatements, ownerAc } from 'better-auth/plugins/organization/access';

const statements = {
	...defaultStatements,
	conversation: ['create', 'readAll', 'update', 'publish', 'delete', 'participate'],
	statement: ['create', 'update', 'moderate', 'delete'],
	analysis: ['read', 'run'],
	report: ['read', 'publish'],
	participantData: ['read', 'export']
} as const;

export const organizationAccessControl = createAccessControl(statements);

export const organizationRoles = {
	owner: organizationAccessControl.newRole({
		...ownerAc.statements,
		conversation: ['create', 'readAll', 'update', 'publish', 'delete', 'participate'],
		statement: ['create', 'update', 'moderate', 'delete'],
		analysis: ['read', 'run'],
		report: ['read', 'publish'],
		participantData: ['read', 'export']
	}),
	admin: organizationAccessControl.newRole({
		...adminAc.statements,
		conversation: ['create', 'readAll', 'update', 'publish', 'delete', 'participate'],
		statement: ['create', 'update', 'moderate', 'delete'],
		analysis: ['read', 'run'],
		report: ['read', 'publish'],
		participantData: ['read', 'export']
	}),
	editor: organizationAccessControl.newRole({
		organization: [],
		member: [],
		invitation: [],
		team: [],
		ac: [],
		conversation: ['create', 'readAll', 'update', 'publish', 'participate'],
		statement: ['create', 'update', 'moderate', 'delete'],
		analysis: ['read'],
		report: ['read', 'publish'],
		participantData: []
	}),
	analyst: organizationAccessControl.newRole({
		organization: [],
		member: [],
		invitation: [],
		team: [],
		ac: [],
		conversation: ['readAll', 'participate'],
		statement: [],
		analysis: ['read', 'run'],
		report: ['read'],
		participantData: []
	}),
	participant: organizationAccessControl.newRole({
		organization: [],
		member: [],
		invitation: [],
		team: [],
		ac: [],
		conversation: ['participate'],
		statement: [],
		analysis: [],
		report: [],
		participantData: []
	})
};

export type OrganizationRole = keyof typeof organizationRoles;
