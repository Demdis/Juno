ALTER TABLE `conversation` ADD `additional_languages` text DEFAULT '[]' NOT NULL CHECK (json_valid(`additional_languages`) and json_type(`additional_languages`) = 'array');
