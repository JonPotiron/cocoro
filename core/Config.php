<?php
class Config {
	const FILE_NAME = 'config.json';
	const DEFAULTS = [
		// category_id => ['name' => string, 'color' => ?string (key of Category::COLORS)]
		'categories' => [],
		// card_id => ['category' => category_id]
		'cards' => [],
	];

	private static ?array $cache = null;

	public static function get_file_path(): string
	{
		return ROOT_PATH.self::FILE_NAME;
	}

	public static function load(): array
	{
		if(is_null(self::$cache)){
			$config = [];
			if(is_file(self::get_file_path())){
				$config = json_decode(file_get_contents(self::get_file_path()),true) ?? [];
			}
			self::$cache = array_merge(self::DEFAULTS,$config);
		}
		return self::$cache;
	}

	public static function get(string $key): mixed
	{
		return self::load()[$key] ?? null;
	}

	// Returns false without writing when the current file isn't valid JSON, so a corrupted config is never overwritten
	public static function update(callable $modifier): bool
	{
		$handle = fopen(self::get_file_path(),'c+');
		if($handle === false){
			return false;
		}
		if(!flock($handle,LOCK_EX)){
			fclose($handle);
			return false;
		}
		$content = stream_get_contents($handle);
		$config = trim($content) === '' ? [] : json_decode($content,true);
		$success = false;
		if(is_array($config)){
			$config = $modifier(array_merge(self::DEFAULTS,$config));
			$json = json_encode($config,JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
			ftruncate($handle,0);
			rewind($handle);
			$success = fwrite($handle,$json) !== false;
			fflush($handle);
			self::$cache = $config;
		}
		flock($handle,LOCK_UN);
		fclose($handle);

		return $success;
	}
}
