<?php

switch($action){
	case 'save':
		$card_id = trim($input['card_id'] ?? '');
		$card_content = trim($input['card_content'] ?? '');
		if(empty($card_id)){
			$JSON['error'] = true;
			$JSON['error_message'] = 'Card id is empty';
			break;
		}
		if(!\Card::is_valid_id($card_id)){
			$JSON['error'] = true;
			$JSON['error_message'] = 'Invalid card id';
			break;
		}
		if(empty($card_content)){
			$JSON['error'] = true;
			$JSON['error_message'] = 'Can\'t set an empty card';
			break;
		}
		$file_path = ROOT_PATH.'public/cards/'.$card_id.'.md';
		if(!file_exists($file_path)){
			$JSON['error'] = true;
			$JSON['error_message'] = 'Card file does not exist';
			break;
		}
		if(!file_put_contents($file_path,$card_content)){
			$JSON['error'] = true;
			$JSON['error_message'] = 'Error while creating file';
			break;
		}
		$JSON['card_content'] = \Card::render($card_content)['html'];
		break;
}
