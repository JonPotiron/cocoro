(function (window, undefined) {
	// Utils
	var turndownService;
	var inline_turndown_service;

	function formData_to_json(formData){
		let object = {};
		formData.forEach((value, key) => {
			// Reflect.has in favor of: object.hasOwnProperty(key)
			if(!Reflect.has(object, key)){
				object[key] = value;
				return;
			}
			if(!Array.isArray(object[key])){
				object[key] = [object[key]];    
			}
			object[key].push(value);
		});
		return JSON.stringify(object);
	}

	if(typeof marked !== 'undefined'){
		marked.use({
			gfm: true,
		});
	}

	// let need_to_fire_change_on_editable = false;
	function format_card_html(card_wrapper_node){
		// Remove first header
		const header = card_wrapper_node.querySelector('h1');
		if(header){
			header.remove();
		}
		// check li without checkbox and add it
		const custom_lists = card_wrapper_node.querySelectorAll('ul:has(li > input[type="checkbox"])');
		custom_lists.forEach(function(custom_list){
			let items_to_update = custom_list.querySelectorAll('li:not(:has(input[type="checkbox"]))');
			items_to_update.forEach(function(item_to_update){
				item_to_update
				let checkbox = document.createElement('input');
				checkbox.type = 'checkbox';
				item_to_update.prepend(checkbox);
			});
		});

		const checkbox_list_items = card_wrapper_node.querySelectorAll('li > input[type="checkbox"]');
		checkbox_list_items.forEach(function(checkbox_list_item){
			let parent = checkbox_list_item.parentNode;

			if(parent.querySelectorAll('.li_content').length === 0){
				// Get checkbox part
				checkbox = parent.removeChild(checkbox_list_item);

				// Edit checkbox to custom
				checkbox.disabled = false;
				checkbox.classList.add('custom_checkbox');

				// Create a span for custom checkbox display
				let checkbox_span = document.createElement('span');
				checkbox_span.classList.add('custom_checkbox_placeholder');
				// checkbox.after(checkbox_span);
				checkbox_span.addEventListener('click',function(){
					let check = this.previousElementSibling;
					check.checked = !check.checked;
				});

				// Set a span around the rest of li
				let content_span = document.createElement('span');
				content_span.classList.add('li_content');
				content_span.innerHTML = parent.innerHTML;

				// Gety everything back as li > checkbox + checkbox_span + content_span
				parent.textContent = '';
				parent.append(checkbox,checkbox_span,content_span);
			}
		});
		// Add editable param
		// const editable_nodes = card_wrapper_node.querySelectorAll('p, li');
		const editable_nodes = card_wrapper_node.querySelectorAll('li > .li_content');
		editable_nodes.forEach(function(editable_node){
			editable_node.setAttribute('contenteditable','plaintext-only');
		});
	}

	function edit_item_as_markdown(event){
		const editable_node = event.target.closest('.li_content');
		if(!editable_node){
			return;
		}
		editable_node.innerText = editable_node.closest('li').dataset.markdown ?? inline_turndown_service.turndown(editable_node.innerHTML);
	}
	function render_edited_item(event){
		const editable_node = event.target.closest('.li_content');
		if(!editable_node){
			return;
		}
		// Split by newline
		let content_parts = editable_node.innerText.split(/\n/);

		// Remove first and set content
		let first_content = content_parts.shift().replace(/(\t|\s{2,})/gm, ' ').trim();
		let parent_li = editable_node.closest('li');
		parent_li.dataset.markdown = first_content;
		editable_node.innerHTML = marked.parseInline(first_content);

		// Foreach (not first) => add a custom li
		content_parts.reverse();
		content_parts.forEach(function(content_part){
			content_part = content_part.replace(/(\t|\s{2,})/gm, ' ').trim();
			if(content_part !== ''){
				let new_li = document.createElement('li');
				new_li.dataset.markdown = content_part;
				new_li.innerHTML = marked.parseInline(content_part);
				parent_li.after(new_li);
			}
		});
		if(first_content === ''){
			parent_li.remove();
		}

		format_card_html(event.currentTarget);
	}

	// On load
	document.addEventListener('DOMContentLoaded', function(event){
		// Ressources
		const root = document.documentElement;
		const main_utils_ajax_error_message = document.querySelector('#main_utils .utils_error');

		// Add card
		const add_card_form = document.querySelector('#main_utils form[name="add_card_form"]');
		const add_card_input = document.querySelector('input[name="card_title"]');
		const add_card_button = document.querySelector('button[name="add_card"]');
		if(add_card_form && add_card_button){
			add_card_button.addEventListener('click',function(e){
				e.preventDefault();
				let data = new FormData(add_card_form);
				fetch(
					this.getAttribute('data-url'),
					{
						'method': 'post',
						'body': formData_to_json(data),
					}
				)
				.then((response) => {
					if (!response.ok) {
						throw new Error(`HTTP error: ${response.status}`);
					}
					return response.json();
				})
				.then((json_data) => {
					// console.log(json_data);
					if(json_data.error){
						main_utils_ajax_error_message.textContent = json_data.error_message;
					} else if(json_data.card_url !== ''){
						// history.pushState({}, '', json_data.card_url);
						window.location.href = json_data.card_url;
					}
				})
				.catch((error) => {
					main_utils_ajax_error_message.textContent = error;
				});
			});
		}
		if(add_card_input){
			add_card_input.addEventListener('keyup',function(e){
				if(e.isComposing) {
					return;
				}
				if(this.value !== ''){
					main_utils_ajax_error_message.textContent = '\u00A0';
				}
			});
		}

		// Add item
		const add_item_form_wrapper = document.querySelector('[data-toggle-target-id="add_item_form_wrapper"]');
		const add_item_form = document.querySelector('form[name="add_item_form"]');
		const add_item_input = document.querySelector('input[name="item_content"]');
		const add_item_button = document.querySelector('button[name="add_item"]');
		const card_wrapper = document.querySelector('#card_wrapper');
		const save_card_button = document.querySelector('button[name="save_card"]');
		// Saves the card as displayed, so pending edits are kept when an item is added
		let save_card = function(new_item_content){
			let card_content = '# '+document.querySelector('#center_header h1').textContent+"\r\n"+turndownService.turndown(card_wrapper);
			if(new_item_content){
				card_content += "\n- [ ] "+new_item_content;
			}
			return fetch(
				save_card_button.getAttribute('data-url'),
				{
					'method': 'post',
					'body': JSON.stringify({
						'card_content': card_content,
						'card_id': card_wrapper.getAttribute('data-card_id'),
					}),
				}
			)
			.then((response) => {
				if (!response.ok) {
					throw new Error(`HTTP error: ${response.status}`);
				}
				return response.json();
			})
			.then((json_data) => {
				if(json_data.error){
					throw new Error(json_data.error_message);
				}
				card_wrapper.innerHTML = json_data.card_content;
				format_card_html(card_wrapper);
			});
		}
		if(add_item_form && add_item_button && save_card_button && card_wrapper){
			add_item_button.addEventListener('click',function(e){
				e.preventDefault();
				const item_content = add_item_input.value.trim();
				if(item_content === ''){
					main_utils_ajax_error_message.textContent = 'Can\'t set an empty item';
					return;
				}
				save_card(item_content)
				.then(() => {
					add_item_input.value = '';
					hide(add_item_form_wrapper);
					hide(main_overlay);
					card_wrapper.scrollTop = card_wrapper.scrollHeight;
				})
				.catch((error) => {
					main_utils_ajax_error_message.textContent = error.message;
				});
			});
		}
		if(add_item_input){
			add_item_input.addEventListener('keyup',function(e){
				if(e.isComposing) {
					return;
				}
				if(this.value !== ''){
					main_utils_ajax_error_message.textContent = '\u00A0';
				}
			});
		}

		// Card display and save
		if(card_wrapper){
			format_card_html(card_wrapper);
			card_wrapper.addEventListener('focusin', edit_item_as_markdown);
			card_wrapper.addEventListener('focusout', render_edited_item);
			turndownService = new TurndownService({
				'headingStyle': 'atx',
				'bulletListMarker': '-'
			});
			// Items keep the Markdown typed by the user (data-markdown) instead of converting their HTML back
			turndownService.addRule('item_source', {
				filter: function (node) {
					return node.classList.contains('li_content') && node.parentNode.dataset.markdown !== undefined;
				},
				replacement: function (content, node) {
					return node.parentNode.dataset.markdown;
				}
			});
			turndownService.addRule('checkbox', {
				filter: function (node, options) {
					return (
						node.nodeName === 'INPUT' &&
						node.getAttribute('type') == 'checkbox'
					);
				},
				replacement: function (content, node, options) {
					return '['+(node.checked ? 'x' : ' ')+'] ';
				}
			});
			// Items are read back with marked.parseInline, but Turndown has no inline mode.
			// Its own escapes are kept; the leading sentinel char only stops its line-start ones (^#, ^-, ^1. ...) from matching.
			inline_turndown_service = new TurndownService();
			inline_turndown_service.escape = function(text){
				return TurndownService.prototype.escape.call(this, '\u0000' + text).slice(1);
			};
		}
		if(save_card_button && card_wrapper) {
			save_card_button.addEventListener('click',function(e){
				e.preventDefault();
				save_card()
				.catch((error) => {
					main_utils_ajax_error_message.textContent = error.message;
				});
			});
		}

		// Categories
		const category_data_node = document.getElementById('category_data');
		const category_form = document.querySelector('form[name="category_form"]');
		if(category_data_node && category_form){
			let category_data = JSON.parse(category_data_node.textContent);
			const category_input = category_form.querySelector('input[name="category_name"]');
			const category_card_id_input = category_form.querySelector('input[name="card_id"]');
			const category_list = category_form.querySelector('.category_list');
			const category_colors = category_form.querySelector('.category_colors');
			const category_error = category_form.querySelector('.utils_error');
			const category_submit_button = category_form.querySelector('button[name="submit_category"]');
			const plus_svg = category_submit_button.innerHTML;
			const check_svg = '<svg width="256" height="256" version="1.1" viewBox="0 0 256 256" xml:space="preserve" xmlns="http://www.w3.org/2000/svg" fill="currentColor"><path d="m121.86 182.27 88.035-88.035-20.506-20.506-67.529 67.529-39.244-39.244-20.506 20.506 39.244 39.244z" /></svg>';

			let get_card_category = function(card_id){
				const category_id = category_data.cards[card_id];
				const category = category_data.categories[category_id];
				if(!category){
					return null;
				}
				return {
					id: category_id,
					name: category.name,
					color: category_data.colors[category.color] ? category.color : null,
				};
			}
			let set_category_color = function(node, color){
				if(color){
					node.style.setProperty('--category-color', category_data.colors[color]);
				} else {
					node.style.removeProperty('--category-color');
				}
			}
			let render_category_footers = function(){
				document.querySelectorAll('.category_footer').forEach(function(footer){
					const category = get_card_category(footer.dataset.card_id);
					footer.querySelector(':scope > span').textContent = category ? category.name : '';
					footer.classList.toggle('has_category', category !== null);
					set_category_color(footer, category ? category.color : null);
				});
			}
			// reset_input: on success, set input back to the card's (new) category name
			let send_category = function(action, data, reset_input){
				fetch(category_form.dataset.api_url + action, {
					'method': 'post',
					'body': JSON.stringify(data),
				})
				.then((response) => {
					if (!response.ok) {
						throw new Error(`HTTP error: ${response.status}`);
					}
					return response.json();
				})
				.then((json_data) => {
					category_error.textContent = json_data.error ? json_data.error_message : '';
					if(json_data.category_data){
						category_data = json_data.category_data;
						render_category_footers();
						render_category_picker(reset_input && !json_data.error);
					}
				})
				.catch((error) => {
					category_error.textContent = error;
				});
			}
			let assign_category = function(category_name){
				send_category('assign', {
					'card_id': category_card_id_input.value,
					'category_name': category_name,
				}, true);
			}
			let render_category_picker = function(reset_input){
				const current = get_card_category(category_card_id_input.value);

				if(reset_input){
					category_input.value = current ? current.name : '';
				}
				category_input.placeholder = current ? 'Delete category' : 'New category';
				category_submit_button.innerHTML = current ? check_svg : plus_svg;
				category_submit_button.setAttribute('aria-label', current ? 'Rename category' : 'Add category');

				category_list.textContent = '';
				let no_category_swatch = document.createElement('button');
				no_category_swatch.type = 'button';
				no_category_swatch.classList.add('category_swatch', 'no_color');
				no_category_swatch.title = 'No category';
				no_category_swatch.setAttribute('aria-label', 'No category');
				no_category_swatch.setAttribute('aria-pressed', current ? 'false' : 'true');
				if(current){
					no_category_swatch.addEventListener('click', function(){
						assign_category('');
					});
				} else {
					no_category_swatch.innerHTML = check_svg;
				}
				category_list.append(no_category_swatch);

				Object.entries(category_data.categories)
					.sort((a, b) => a[1].name.localeCompare(b[1].name))
					.forEach(function([category_id, category]){
						let chip = document.createElement('button');
						chip.type = 'button';
						chip.classList.add('category_chip');
						let chip_label = document.createElement('span');
						chip_label.textContent = category.name;
						chip.append(chip_label);
						chip.title = category.name;
						chip.setAttribute('aria-pressed', current && current.id === category_id ? 'true' : 'false');
						set_category_color(chip, category_data.colors[category.color] ? category.color : null);
						chip.addEventListener('click', function(){
							assign_category(category.name);
						});
						category_list.append(chip);
					});

				category_colors.textContent = '';
				category_colors.hidden = current === null;
				if(current){
					['', ...Object.keys(category_data.colors)].forEach(function(color){
						let swatch = document.createElement('button');
						swatch.type = 'button';
						swatch.classList.add('category_swatch');
						if(color === ''){
							swatch.classList.add('no_color');
						}
						set_category_color(swatch, color);
						const label = color === '' ? 'No color' : color;
						swatch.title = label;
						swatch.setAttribute('aria-label', label);
						const is_selected = (current.color ?? '') === color;
						swatch.setAttribute('aria-pressed', is_selected ? 'true' : 'false');
						if(is_selected){
							swatch.innerHTML = check_svg;
						}
						swatch.addEventListener('click', function(){
							send_category('set_color', {
								'category_id': current.id,
								'color': color,
							}, false);
						});
						category_colors.append(swatch);
					});
				}
			}

			document.querySelectorAll('.category_footer').forEach(function(footer){
				footer.addEventListener('click', function(){
					category_card_id_input.value = footer.dataset.card_id;
					category_error.textContent = '';
					render_category_picker(true);
				});
			});
			category_submit_button.addEventListener('click', function(e){
				e.preventDefault();
				const current = get_card_category(category_card_id_input.value);
				const category_name = category_input.value.trim();
				if(current === null){
					if(category_name !== ''){
						assign_category(category_name);
					}
					return;
				}
				if(category_name === ''){
					const card_count = Object.values(category_data.cards).filter((category_id) => category_id === current.id).length;
					if(confirm('Delete category "' + current.name + '"? It will be removed from ' + card_count + ' card(s).')){
						send_category('delete', {'category_id': current.id}, true);
					}
					return;
				}
				if(category_name !== current.name){
					send_category('rename', {
						'category_id': current.id,
						'category_name': category_name,
					}, true);
				}
			});
		}

		// UTILS //
			// Toggle
		const main_overlay = document.querySelector('#main_overlay');
		const toggle_buttons = document.querySelectorAll('[data-toggle-target]');
		toggle_buttons.forEach(function(toggle_button){
			toggle_button.addEventListener('click',function(){
				let targets = document.querySelectorAll('[data-toggle-target-id="'+toggle_button.dataset.toggleTarget+'"');
				targets.forEach(function(target){
					if(target.classList.contains('visible')){
						hide(main_overlay);
						hide(target);
					} else {
						show(main_overlay);
						show(target);
						let first_input = target.querySelector('input:not([type="hidden"])');
						if(first_input && !target.hasAttribute('data-toggle-no-focus')){
							first_input.focus();
						}
					}
				});
			});
		});
		const targets = document.querySelectorAll('[data-toggle-target-id]');
		main_overlay.addEventListener('click',function(){
			hide(main_overlay);
			targets.forEach(function(target){
				hide(target);
			});
		});
			// show / hide
		let hide = function(node){
			node.classList.remove('visible');
			node.classList.add('invisible');
		}
		let show = function(node){
			node.classList.remove('invisible');
			node.classList.add('visible');
		}
	});
})(window);


