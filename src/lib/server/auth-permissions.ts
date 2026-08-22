import { createAccessControl } from 'better-auth/plugins/access';
import { adminAc, defaultStatements, ownerAc } from 'better-auth/plugins/organization/access';

export const organizationPermissionStatements = {
	...defaultStatements,
	workspace: ['read'],
	memberDirectory: ['read', 'manage'],
	conversationAccess: ['manage'],
	conversation: ['create', 'readAll', 'update', 'publish', 'delete', 'participate'],
	flow: ['read', 'manage'],
	statement: ['read', 'create', 'update', 'moderate', 'reword', 'archive', 'delete'],
	analysis: ['read', 'run'],
	report: ['read', 'publish'],
	source: ['read', 'edit'],
	ambassadorAssignment: ['manage'],
	participantData: ['read', 'export'],
	organizationEvent: ['read']
} as const;

export type OrganizationPermissionResource = keyof typeof organizationPermissionStatements;
export type OrganizationPermissionRequest = {
	[Resource in OrganizationPermissionResource]?: Array<
		(typeof organizationPermissionStatements)[Resource][number]
	>;
};

export const organizationAccessControl = createAccessControl(organizationPermissionStatements);

const viewerStatements = {
	organization: [],
	member: [],
	invitation: [],
	team: [],
	ac: [],
	workspace: ['read'],
	memberDirectory: [],
	conversationAccess: [],
	conversation: ['readAll', 'participate'],
	flow: ['read'],
	statement: ['read'],
	analysis: ['read'],
	report: ['read'],
	source: ['read'],
	ambassadorAssignment: [],
	participantData: [],
	organizationEvent: []
} as const;

const moderatorStatements = {
	...viewerStatements,
	statement: ['read', 'moderate', 'reword', 'archive'],
	participantData: ['read']
} as const;

export const organizationRoles = {
	owner: organizationAccessControl.newRole({
		...ownerAc.statements,
		workspace: ['read'],
		memberDirectory: ['read', 'manage'],
		conversationAccess: ['manage'],
		conversation: ['create', 'readAll', 'update', 'publish', 'delete', 'participate'],
		flow: ['read', 'manage'],
		statement: ['read', 'create', 'update', 'moderate', 'reword', 'archive', 'delete'],
		analysis: ['read', 'run'],
		report: ['read', 'publish'],
		participantData: ['read', 'export'],
		source: ['read', 'edit'],
		ambassadorAssignment: ['manage'],
		organizationEvent: ['read']
	}),
	admin: organizationAccessControl.newRole({
		...adminAc.statements,
		workspace: ['read'],
		memberDirectory: ['read', 'manage'],
		conversationAccess: ['manage'],
		conversation: ['create', 'readAll', 'update', 'publish', 'delete', 'participate'],
		flow: ['read', 'manage'],
		statement: ['read', 'create', 'update', 'moderate', 'reword', 'archive', 'delete'],
		analysis: ['read', 'run'],
		report: ['read', 'publish'],
		participantData: ['read', 'export'],
		source: ['read', 'edit'],
		ambassadorAssignment: ['manage'],
		organizationEvent: []
	}),
	moderator: organizationAccessControl.newRole(moderatorStatements),
	viewer: organizationAccessControl.newRole(viewerStatements),
	participant: organizationAccessControl.newRole({
		organization: [],
		member: [],
		invitation: [],
		team: [],
		ac: [],
		workspace: [],
		memberDirectory: [],
		conversationAccess: [],
		conversation: ['participate'],
		flow: [],
		statement: [],
		analysis: [],
		report: [],
		source: [],
		ambassadorAssignment: [],
		participantData: [],
		organizationEvent: []
	})
};

export type OrganizationRole = keyof typeof organizationRoles;
export type OrganizationAssignableRole = Extract<
	OrganizationRole,
	'admin' | 'moderator' | 'viewer' | 'participant'
>;

/** Platform administrators may assign the ownership role; organization administrators may not. */
export type OrganizationPlatformAssignableRole = OrganizationRole;
