import { createAccessControl } from 'better-auth/plugins/access';
import { adminAc, defaultStatements, userAc } from 'better-auth/plugins/admin/access';

const statements = {
	...defaultStatements,
	organizationApplication: ['create', 'review', 'approve', 'reject']
} as const;

export const platformAccessControl = createAccessControl(statements);

export const platformRoles = {
	platformAdmin: platformAccessControl.newRole({
		...adminAc.statements,
		organizationApplication: ['review', 'approve', 'reject']
	}),
	organizationApplicant: platformAccessControl.newRole({
		...userAc.statements,
		organizationApplication: ['create']
	}),
	user: platformAccessControl.newRole({
		...userAc.statements,
		organizationApplication: []
	})
};

export type PlatformRole = keyof typeof platformRoles;
