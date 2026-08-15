DROP TRIGGER IF EXISTS `organization_registration_request_single_pending_insert`;

CREATE TRIGGER `organization_registration_request_single_unapproved_insert`
BEFORE INSERT ON `organization_registration_request`
WHEN EXISTS (
	SELECT 1
	FROM `organization_registration_request`
	WHERE `applicant_user_id` = NEW.`applicant_user_id`
		AND `status` <> 'approved'
)
BEGIN
	SELECT RAISE(ABORT, 'organization applicant already has an unapproved request');
END;
