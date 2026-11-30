<?php
namespace Helper;

use League\CommonMark\Extension\CommonMark\Node\Block\Heading;
use League\CommonMark\Extension\CommonMark\Node\Block\ListItem;
use League\CommonMark\Node\Block\Document;
use League\CommonMark\Node\Block\Paragraph;
use League\CommonMark\Node\Inline\Text;

class CommonmarkTreeModificator {

	public static function extract_h1(Document &$document): string
	{
		$header_text = '';
		foreach ($document->iterator() as $node) {
			if (($node instanceof Heading) && $node->getLevel() == 1 && $node->hasChildren()){
				// We suppose there's only one text node as children of h1 and thus getting only the first found
				foreach($node->children() as $child_node){
					if(($child_node instanceof Text)){
						$header_text = $child_node->getLiteral();
						$node->detach();
						break 2;
					}
				}
			}
		}

		return $header_text;
	}

	// Source is read from the raw lines of the item's paragraph, without list and task markers
	public static function add_list_items_source(Document $document, string $markdown, string $attribute = 'data-markdown'): void
	{
		$lines = preg_split('/\r\n|\r|\n/',$markdown);
		foreach($document->iterator() as $node){
			if(!($node instanceof ListItem)){
				continue;
			}
			$paragraph = $node->firstChild();
			if(!($paragraph instanceof Paragraph) || is_null($paragraph->getStartLine())){
				continue;
			}
			$paragraph_lines = array_slice($lines,$paragraph->getStartLine() - 1,$paragraph->getEndLine() - $paragraph->getStartLine() + 1);
			$source = implode(' ',array_map('trim',$paragraph_lines));
			$source = preg_replace('/^(?:[-*+]|\d+[.)])\s+(?:\[[ xX]\]\s+)?/','',$source);
			$node->data->set('attributes/'.$attribute,$source);
		}
	}
}

