(() => {
  const brands = [
    ['WaterTech', 'watertech', ['watertech-video-tecnico', 'watertech-institucional', 'watertech-checklist', 'watertech-lagoa']],
    ['Bow Studio', 'bow-studio', ['bow-gta']],
    ['Flash Pizzaria', 'flash-pizzaria', ['flash-anuncio', 'pizza-preparo', 'flash-campanhas', 'flash-pizzas-35']],
    ['Mil Itens', 'mil-itens', ['mil-itens-utilidades', 'mil-itens-brinquedos', 'mil-itens-tour', 'ferro']],
    ['Al Forno', 'al-forno', ['al-forno-pizza', 'al-forno']],
    ['CredBrasil Fiança', 'credbrasil-fianca', ['cred']],
    ['BioHome', 'biohome', ['biohome-cozinha', 'biohome-pia']],
    ['Limpa Tóca', 'limpa-toca', ['limpa-toca-visita', 'limpa-toca-odores']],
    ['Rainha Restaurante', 'rainha-restaurante', ['rainha', 'rainha-almoco', 'rainha-tradicao']],
    ['Consertos da Vovó', 'consertos-da-vovo', ['vovo']],
    ['Serra do Itaqueri', 'serra-do-itaqueri', ['serra']],
    ['Monteiro Barbearia', 'monteiro-barbearia', ['monteiro']],
    ['Naza Kids', 'naza-kids', ['nazakids', 'evento-infantil']],
    ['Casa das Crianças', 'casa-das-criancas', ['feijoada-casa-criancas', 'casa-criancas-post', 'casa-criancas-feijoada', 'casa-criancas-judo', 'casa-criancas-astronomia']],
    ['Casa&Vida', 'casa-e-vida', ['guirlanda-evento', 'brava-inox', 'tramontina-pressao', 'betanin-mop', 'oster-fritadeira', 'mimo-frigideiras', 'leonora-pratos']],
    ['Delomantos', 'delomantos', ['camisa-brasil-escura', 'camisa-brasil-amarela']],
    ['Wenzel Marmoraria', 'wenzel-marmoraria', ['wenzel-identidade', 'wenzel-brandbook', 'wenzel-carrossel']]
  ].map(([name, cover, ids]) => ({
    name, cover, projects: ids.map(id => 'selecionado-' + id)
  }));

  const known = new Map(brands.flatMap(brand => brand.projects.map(id => [id, brand.name])));
  const casaVidaBrands = new Set(['tramontina', 'bettanin', 'betanin', 'oster', 'mimo', 'leonora', 'casa e vida', 'casa & vida', 'casa&vida']);
  const unmatched = 'Marca a confirmar';
  const catalogNames = [...brands.map(brand => brand.name), 'Paraquedas Náutica', 'Ronan Bueno'];
  const services = [
    ['Design e identidade', ['Identidades']],
    ['Conteúdo para marcas', ['Posts', 'Carrosséis']],
    ['Audiovisual e movimento', ['Vídeos']],
    ['Apresentações', ['Apresentações']],
    ['Sites e Landing pages', ['Digital']]
  ];
  const normalize = value => value.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
  function brandOf(project) {
    if (known.has(project.id)) return known.get(project.id);
    const title = normalize(project.title).split(/\s[—–-]\s/)[0].trim();
    if (casaVidaBrands.has(title)) return 'Casa&Vida';
    return catalogNames.find(name => normalize(name) === title) || unmatched;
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
    let disposeViewer = () => {};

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
      disposeViewer();
      back.hidden = views.length < 2 && !view.tunnel;
      dialog.classList.toggle('is-viewing-project', Boolean(view.project));
      choices.className = '';
      if (view.project) {
        title.textContent = view.project.title;
        disposeViewer = window.mountPortfolioViewer(choices, view.project);
        if (window.gsap && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
          window.gsap.from(choices, { x: 52, opacity: 0, duration: .38, ease: 'power3.out', clearProps: 'transform,opacity' });
        }
      } else if (view.brand) {
        title.textContent = view.brand;
        const matches = projects.filter(project => brandOf(project) === view.brand &&
          (!view.categories || view.categories.includes(project.category)));
        choices.className = 'browse-project-grid';
        if (view.tunnel && matches.length) {
          const leadId = brands.find(brand => brand.name === view.brand)?.projects[0];
          const lead = matches.find(project => project.id === leadId) || matches[0];
          const feature = document.createElement('div');
          feature.className = 'tunnel-detail-feature';
          const card = projectCard(lead);
          const description = document.createElement('div');
          description.className = 'tunnel-detail-description';
          const paragraph = document.createElement('p');
          paragraph.textContent = lead.description;
          const viewProject = document.createElement('button');
          viewProject.type = 'button';
          viewProject.className = 'underlink';
          viewProject.textContent = 'Abrir projeto';
          viewProject.addEventListener('click', () => card.querySelector('button').click());
          description.append(paragraph, viewProject);
          feature.append(card, description);
          const more = document.createElement('div');
          more.className = 'tunnel-detail-more';
          more.append(...matches.filter(project => project !== lead).map(projectCard));
          choices.replaceChildren(feature);
          if (more.childElementCount) choices.append(more);
        } else if (matches.length) choices.replaceChildren(...matches.map(projectCard));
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
      dialog.classList.toggle('tunnel-detail', Boolean(view.tunnel));
      if (!dialog.open) dialog.showModal();
      render();
    }

    browse.addEventListener('click', () => open({}, browse));
    back.addEventListener('click', () => {
      if (views.length < 2) {
        dialog.close();
        return;
      }
      views.pop();
      render();
    });
    dialog.addEventListener('close', () => {
      disposeViewer();
      dialog.classList.remove('is-viewing-project');
      trigger?.focus({ preventScroll: true });
    });
    document.addEventListener('portfolio:open-brand', event => {
      open({ brand: event.detail.brand, tunnel: true }, event.detail.trigger);
    });

    return {
      refresh() { if (dialog.open && views.length && !views.at(-1).project) render(false); },
      showBrandContents(project, opener) {
        open({ brand: brandOf(project), categories: ['Posts', 'Carrosséis'] }, opener);
      },
      showProject(project, opener) {
        if (!project.media?.length) return false;
        if (dialog.open) {
          views.push({ project });
          render();
        } else {
          open({ brand: brandOf(project) }, opener);
          views.push({ project });
          render();
        }
        return true;
      }
    };
  };
})();
