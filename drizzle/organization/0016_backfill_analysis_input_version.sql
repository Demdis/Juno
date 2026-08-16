UPDATE `conversation`
SET `analysis_input_version` = `vote_version`
WHERE `analysis_input_version` < `vote_version`;
