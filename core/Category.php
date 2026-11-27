<?php
class Category {
	// Paul Tol's colour-blind safe "light" scheme (https://personal.sron.nl/~pault/): 9 colors is its recommended maximum.
	// Keys are stored in config.json: don't rename them.
	const COLORS = [
		'blue' => '#77AADD',
		'sky' => '#99DDFF',
		'mint' => '#44BB99',
		'pear' => '#BBCC33',
		'olive' => '#AAAA00',
		'yellow' => '#EEDD88',
		'orange' => '#EE8866',
		'pink' => '#FFAABB',
		'grey' => '#DDDDDD',
	];

	public static function get_id_from_name(string $name): string
	{
		return trim(\Helper\Utils::kebab_case_transform($name),'-');
	}

	public static function get_card_category(string $card_id): ?array
	{
		$category_id = Config::get('cards')[$card_id]['category'] ?? null;
		$category = Config::get('categories')[$category_id] ?? null;
		if(is_null($category)){
			return null;
		}
		return [
			'id' => $category_id,
			'name' => $category['name'],
			'color' => isset(self::COLORS[$category['color'] ?? '']) ? $category['color'] : null,
		];
	}

	public static function get_client_data(): array
	{
		$cards = [];
		foreach(Config::get('cards') as $card_id => $card){
			if(!empty($card['category'])){
				$cards[$card_id] = $card['category'];
			}
		}
		return [
			'colors' => self::COLORS,
			'categories' => Config::get('categories'),
			'cards' => $cards,
		];
	}

	public static function render_footer(string $card_id): string
	{
		$category = self::get_card_category($card_id);
		return \Helper\Template::parse_template('category.footer.html',[
			'CARD_ID' => $card_id,
			'CATEGORY_NAME' => is_null($category) ? '' : htmlspecialchars($category['name']),
			'CATEGORY_CLASS' => is_null($category) ? '' : ' has_category',
			'CATEGORY_STYLE' => is_null($category['color'] ?? null) ? '' : '--category-color: '.self::COLORS[$category['color']].';',
		]);
	}

	public static function render_form(): string
	{
		return \Helper\Template::parse_template('category.form.html',[
			'CATEGORY_API_URL' => HOST.'api/category/',
			'CATEGORY_DATA' => json_encode(
				self::get_client_data(),
				JSON_FORCE_OBJECT | JSON_HEX_TAG | JSON_HEX_AMP | JSON_HEX_APOS | JSON_HEX_QUOT
			),
		]);
	}
}
