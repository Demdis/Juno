CREATE TRIGGER `organization_registration_request_single_pending_insert`
BEFORE INSERT ON `organization_registration_request`
WHEN NEW.`status` = 'pending'
	AND EXISTS (
		SELECT 1
		FROM `organization_registration_request`
		WHERE `applicant_user_id` = NEW.`applicant_user_id`
			AND `status` = 'pending'
	)
BEGIN
	SELECT RAISE(ABORT, 'organization applicant already has a pending request');
END;
