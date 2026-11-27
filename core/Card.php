<?php
class Card {
	// Ids are used as file names: restricting chars prevents path traversal
	public static function is_valid_id(string $card_id): bool
	{
		return preg_match('/^[a-zA-Z0-9_-]+$/',$card_id) === 1;
	}

	public static function get_file_path(string $card_id): string
	{
		return ROOT_PATH.'public/cards/'.$card_id.'.md';
	}

	public static function exists(string $card_id): bool
	{
		return self::is_valid_id($card_id) && is_file(self::get_file_path($card_id));
	}

	public static function get_avatar_url(string $card_id, string $card_title): string
	{
		$img_relative_path = 'public/cards/'.$card_id.'.png';
		if(!file_exists(ROOT_PATH.$img_relative_path)){
			\Helper\Image::generate_github_like_avatar($card_title,ROOT_PATH.$img_relative_path);
		}
		return HOST.$img_relative_path;
	}
}
