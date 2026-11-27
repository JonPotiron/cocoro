<?php
namespace Helper;
class Template {
	public static function parse_template(string $template_path, array $vars): string
	{
		$content = file_get_contents(ROOT_PATH.'template/'.$template_path);
		if($content === false){
			exit($template_path.' template file not found');
		}
		$default_vars = ['HOST' => HOST];
		if(str_contains($content,'{LOGO_CONTENT}')){
			$default_vars['LOGO_CONTENT'] = file_get_contents(ROOT_PATH.'public/img/cocoro_logo.svg');
		}
		// strtr: single pass, so inserted values are never re-parsed, and "$1" or "\" in values are kept as is
		$replacements = [];
		foreach(array_merge($default_vars,$vars) as $var_key => $var_value){
			$replacements['{'.$var_key.'}'] = $var_value;
		}
		return strtr($content,$replacements);
	}
}