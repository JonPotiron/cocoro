<?php

switch($action){
	case 'add_card':
		$title = trim($input['card_title'] ?? '');
		$card_id = trim(\Helper\Utils::kebab_case_transform($title),'-');
		if(!empty($title) && $card_id === ''){
			$JSON['error'] = true;
			$JSON['error_message'] = 'Title must contain at least one letter or digit';
		} elseif(!empty($title)){
			$file_path = ROOT_PATH.'public/cards/'.$card_id.'.md';
			if(!file_exists($file_path)){
				\Helper\FileSystemIO::create_unexistant_folders_from_path(ROOT_PATH.'public/cards/');
				$content = '# '.$title;
				if(!file_put_contents($file_path,$content)){
					$JSON['error'] = true;
					$JSON['error_message'] = 'Error while creating file';
				}
			}
		} else {
			$JSON['error'] = true;
			$JSON['error_message'] = 'Can\'t use an empty title';
		}
		$JSON['card_url'] = $JSON['error'] ? '' : HOST.$card_id;
		break;
}
