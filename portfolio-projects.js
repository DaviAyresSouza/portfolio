(() => {
  const brands = [
    ['WaterTech', ['watertech-video-tecnico', 'watertech-institucional', 'watertech-checklist', 'watertech-lagoa']],
    ['Bow Studio', ['bow-gta']],
    ['Flash Pizzaria', ['flash-anuncio']],
    ['Mil Itens', ['mil-itens-utilidades', 'mil-itens-brinquedos', 'mil-itens-tour']],
    ['Al Forno', ['al-forno-pizza', 'al-forno']],
    ['CredBrasil Fiança', ['cred']],
    ['BioHome', ['biohome-cozinha', 'biohome-pia']],
    ['Limpa Tóca', ['limpa-toca-visita', 'limpa-toca-odores']],
    ['Rainha Restaurante', ['rainha', 'rainha-almoco']],
    ['Consertos da Vovó', ['vovo']],
    ['Serra do Itaqueri', ['serra']],
    ['Monteiro Barbearia', ['monteiro']],
    ['NazaKids', ['nazakids']],
    ['Casa das Crianças', ['feijoada-casa-criancas']],
    ['Tramontina', ['brava-inox', 'tramontina-pressao']],
    ['Betanin', ['betanin-mop']],
    ['Oster', ['oster-fritadeira']],
    ['Mimo', ['mimo-frigideiras']],
    ['Leonora', ['leonora-pratos']]
  ].map(([name, ids], cover) => ({
    name, cover, projects: ids.map(id => 'selecionado-' + id)
  }));

  const known = new Map(brands.flatMap(brand => brand.projects.map(id => [id, brand.name])));
  const unmatched = 'Marca a confirmar';
  const services = [
    ['Design e identidade', ['Identidades']],
    ['Conteúdo para marcas', ['Posts', 'Carrosséis']],
    ['Audiovisual e movimento', ['Vídeos']],
    ['Experiências digitais', ['Digital']]
  ];
  const normalize = value => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  function brandOf(project) {
    if (known.has(project.id)) return known.get(project.id);
    const title = normalize(project.title).split(/\s[—–-]\s/)[0].trim();
    return brands.find(brand => normalize(brand.name) === title)?.name || unmatched;
  }

  window.PORTFOLIO_BRANDS = brands;
  window.createPortfolioBrowser = ({ currentProjects, projectCard }) => {
    const dialog = document.getElementById('browse-dialog');
    const title = document.getElementById('browse-title');
    const choices = document.getElementById('browse-choices');
    const back = document.getElementById('browse-back');
    const browse = document.getElementById('browse-projects');
    let trigger;
    let views = [];

    function choice(label, count, action) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'browse-choice';
      const name = document.createElement('span');
      const meta = document.createElement('small');
      name.textContent = label;
      meta.textContent = count === 1 ? '1 projeto' : count + ' projetos';
      button.append(name, meta);
      button.addEventListener('click', action);
      return button;
    }

    function render(focus = true) {
      const view = views.at(-1);
      const projects = currentProjects();
      back.hidden = views.length < 2;
      choices.className = '';
      if (view.brand) {
        title.textContent = view.brand;
        const matches = projects.filter(project => brandOf(project) === view.brand &&
          (!view.categories || view.categories.includes(project.category)));
        choices.className = 'browse-project-grid';
        if (matches.length) choices.replaceChildren(...matches.map(projectCard));
        else {
          const empty = document.createElement('p');
          empty.textContent = 'Nenhum projeto publicado nesta seleção.';
          choices.replaceChildren(empty);
        }
      } else if (view.categories) {
        title.textContent = view.service;
        const counts = new Map();
        projects.filter(project => view.categories.includes(project.category)).forEach(project => {
          const brand = brandOf(project);
          counts.set(brand, (counts.get(brand) || 0) + 1);
        });
        const names = [...counts.keys()].sort((a, b) => a === unmatched ? 1 : b === unmatched ? -1 : a.localeCompare(b, 'pt-BR'));
        choices.replaceChildren(...names.map(name => choice(name, counts.get(name), () => {
          views.push({ brand: name, categories: view.categories });
          render();
        })));
      } else {
        title.textContent = 'Todos os projetos';
        choices.replaceChildren(...services.map(([service, categories]) => {
          const count = projects.filter(project => categories.includes(project.category)).length;
          const button = choice(service, count, () => {
            views.push({ service, categories });
            render();
          });
          button.disabled = !count;
          return button;
        }));
      }
      if (focus) {
        dialog.scrollTop = 0;
        title.focus({ preventScroll: true });
      }
    }

    function open(view, opener) {
      trigger = opener;
      views = [view];
      if (!dialog.open) dialog.showModal();
      render();
    }

    browse.addEventListener('click', () => open({}, browse));
    back.addEventListener('click', () => {
      views.pop();
      render();
    });
    dialog.addEventListener('close', () => trigger?.focus({ preventScroll: true }));
    document.addEventListener('portfolio:open-brand', event => {
      open({ brand: event.detail.brand }, event.detail.trigger);
    });

    return { refresh: () => { if (dialog.open && views.length && !document.getElementById('project-dialog').open) render(false); } };
  };
})();
