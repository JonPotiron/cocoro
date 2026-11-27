<?php

switch($action){
	case 'assign':
		$card_id = trim($input['card_id'] ?? '');
		$category_name = trim($input['category_name'] ?? '');
		if(!\Card::exists($card_id)){
			$JSON['error'] = true;
			$JSON['error_message'] = 'Card does not exist';
			break;
		}
		$category_id = \Category::get_id_from_name($category_name);
		if($category_name !== '' && $category_id === ''){
			$JSON['error'] = true;
			$JSON['error_message'] = 'Category must contain at least one letter or digit';
			break;
		}
		$saved = \Config::update(function(array $config) use ($card_id,$category_id,$category_name){
			if($category_id === ''){
				unset($config['cards'][$card_id]['category']);
				if(empty($config['cards'][$card_id])){
					unset($config['cards'][$card_id]);
				}
			} else {
				if(!isset($config['categories'][$category_id])){
					$config['categories'][$category_id] = [
						'name' => $category_name,
						'color' => null,
					];
				}
				$config['cards'][$card_id]['category'] = $category_id;
			}
			return $config;
		});
		if(!$saved){
			$JSON['error'] = true;
			$JSON['error_message'] = 'Error while saving config';
		}
		break;
	case 'set_color':
		$category_id = trim($input['category_id'] ?? '');
		$color = trim($input['color'] ?? '');
		if(!isset(\Config::get('categories')[$category_id])){
			$JSON['error'] = true;
			$JSON['error_message'] = 'Category does not exist';
			break;
		}
		if($color !== '' && !isset(\Category::COLORS[$color])){
			$JSON['error'] = true;
			$JSON['error_message'] = 'Unknown color';
			break;
		}
		$saved = \Config::update(function(array $config) use ($category_id,$color){
			$config['categories'][$category_id]['color'] = $color === '' ? null : $color;
			return $config;
		});
		if(!$saved){
			$JSON['error'] = true;
			$JSON['error_message'] = 'Error while saving config';
		}
		break;
	case 'rename':
		// Category id is the slug of its name: renaming re-keys the category and its cards links
		$category_id = trim($input['category_id'] ?? '');
		$category_name = trim($input['category_name'] ?? '');
		$categories = \Config::get('categories');
		if(!isset($categories[$category_id])){
			$JSON['error'] = true;
			$JSON['error_message'] = 'Category does not exist';
			break;
		}
		$new_category_id = \Category::get_id_from_name($category_name);
		if($new_category_id === ''){
			$JSON['error'] = true;
			$JSON['error_message'] = 'Category must contain at least one letter or digit';
			break;
		}
		if($new_category_id !== $category_id && isset($categories[$new_category_id])){
			$JSON['error'] = true;
			$JSON['error_message'] = 'A category with this name already exists';
			break;
		}
		$saved = \Config::update(function(array $config) use ($category_id,$new_category_id,$category_name){
			$category = $config['categories'][$category_id];
			$category['name'] = $category_name;
			unset($config['categories'][$category_id]);
			$config['categories'][$new_category_id] = $category;
			foreach($config['cards'] as $card_id => $card){
				if(($card['category'] ?? null) === $category_id){
					$config['cards'][$card_id]['category'] = $new_category_id;
				}
			}
			return $config;
		});
		if(!$saved){
			$JSON['error'] = true;
			$JSON['error_message'] = 'Error while saving config';
		}
		break;
	case 'delete':
		$category_id = trim($input['category_id'] ?? '');
		if(!isset(\Config::get('categories')[$category_id])){
			$JSON['error'] = true;
			$JSON['error_message'] = 'Category does not exist';
			break;
		}
		$saved = \Config::update(function(array $config) use ($category_id){
			unset($config['categories'][$category_id]);
			foreach($config['cards'] as $card_id => $card){
				if(($card['category'] ?? null) === $category_id){
					unset($config['cards'][$card_id]['category']);
					if(empty($config['cards'][$card_id])){
						unset($config['cards'][$card_id]);
					}
				}
			}
			return $config;
		});
		if(!$saved){
			$JSON['error'] = true;
			$JSON['error_message'] = 'Error while saving config';
		}
		break;
}

$JSON['category_data'] = \Category::get_client_data();
