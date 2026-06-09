$(function () {
    /* ÉTAT DE L'APPLICATION */
    var tasks = []; // Tableau principal des tâches
    var editId = null; // ID en cours d'édition
    var delId = null; // ID en attente de suppression
    var stFilter = "all"; // Filtre statut actif
    var prFilter = "all"; // Filtre priorité actif
    var STORE = "ktasks_v2"; // Clé localStorage

    /* Dictionnaires de labels */
    var PLAB = { high: "Haute", medium: "Moyenne", low: "Basse" };
    var SLAB = { todo: "À faire", inprogress: "En cours", done: "Terminé" };

    /* PERSISTANCE — localStorage (try/catch pour env. aperçu) */
    function loadData() {
        try {
            var raw = localStorage.getItem(STORE);
            if (raw) tasks = JSON.parse(raw);
        } catch (e) { }
        if (!tasks.length) seed();
    }

    function saveData() {
        try {
            localStorage.setItem(STORE, JSON.stringify(tasks));
        } catch (e) { }
    }

    /* Données de démonstration */
    function seed() {
        var d = new Date().toISOString();
        tasks = [
            {
                id: uid(),
                title: "Concevoir la maquette UI",
                description: "Wireframes pour la page d'accueil et le tableau de bord.",
                priority: "high",
                status: "todo",
                createdAt: d,
            },
            {
                id: uid(),
                title: "Développer l'API REST",
                description:
                    "Implémenter les endpoints pour les utilisateurs et projets.",
                priority: "high",
                status: "inprogress",
                createdAt: d,
            },
            {
                id: uid(),
                title: "Mettre en place les tests",
                description: "Couverture de 80 % du code source avec Jest.",
                priority: "medium",
                status: "inprogress",
                createdAt: d,
            },
            {
                id: uid(),
                title: "Rédiger la documentation",
                description: "Guide utilisateur et référence technique complète.",
                priority: "medium",
                status: "todo",
                createdAt: d,
            },
            {
                id: uid(),
                title: "Configurer le CI/CD",
                description: "Pipeline GitHub Actions avec déploiement automatique.",
                priority: "low",
                status: "todo",
                createdAt: d,
            },
            {
                id: uid(),
                title: "Réunion de lancement",
                description: "Présentation du projet à toute l'équipe.",
                priority: "low",
                status: "done",
                createdAt: d,
            },
        ];
        saveData();
    }

    /* UTILITAIRES */
    function uid() {
        return "t" + Date.now() + Math.random().toString(36).slice(2, 7);
    }

    function fmtDate(iso) {
        return new Date(iso).toLocaleDateString("fr-FR", {
            day: "2-digit",
            month: "2-digit",
            year: "numeric",
        });
    }

    /* Échappement HTML (protection XSS) */
    function esc(s) {
        return $("<span>")
            .text(s || "")
            .html();
    }

    function find(id) {
        return (
            tasks.filter(function (t) {
                return t.id === id;
            })[0] || null
        );
    }

    /* RENDU DU TABLEAU KANBAN */
    function render() {
        ["todo", "inprogress", "done"].forEach(function (st) {
            var $ul = $("#list-" + st);
            $ul.empty();

            /* Application des filtres combinés */
            var vis = tasks.filter(function (t) {
                return (
                    t.status === st &&
                    (stFilter === "all" || t.status === stFilter) &&
                    (prFilter === "all" || t.priority === prFilter)
                );
            });

            if (!vis.length) {
                $ul.html('<div class="empty-col">Aucune tâche</div>');
            } else {
                $.each(vis, function (_, t) {
                    $ul.append(buildCard(t));
                });
            }

            /* Badge = total réel (sans filtre priorité) */
            $("#badge-" + st).text(
                tasks.filter(function (t) {
                    return t.status === st;
                }).length,
            );
        });

        /* Compteur global dans la barre de filtres */
        var shown = tasks.filter(function (t) {
            return (
                (stFilter === "all" || t.status === stFilter) &&
                (prFilter === "all" || t.priority === prFilter)
            );
        }).length;
        $("#taskCount").text(
            stFilter === "all" && prFilter === "all"
                ? tasks.length + " tâche(s)"
                : shown + " / " + tasks.length + " tâche(s)",
        );

        bindCards();
    }

    /* CONSTRUCTION D'UNE CARTE TÂCHE (HTML)*/
    function buildCard(t) {
        var pc = { high: "ph", medium: "pm", low: "pl" }[t.priority];

        /* Boutons de déplacement – uniquement vers les autres statuts */
        var moves = "";
        if (t.status !== "todo")
            moves +=
                '<button class="btn-mv to-todo" data-id="' +
                t.id +
                '">◀ À faire</button>';
        if (t.status !== "inprogress")
            moves +=
                '<button class="btn-mv to-prog" data-id="' +
                t.id +
                '">⚡ En cours</button>';
        if (t.status !== "done")
            moves +=
                '<button class="btn-mv to-done" data-id="' +
                t.id +
                '">✔ Terminé</button>';

        var desc = t.description
            ? '<p class="c-desc">' + esc(t.description) + "</p>"
            : "";

        return (
            '<div class="t-card ' +
            pc +
            '" data-id="' +
            t.id +
            '">' +
            '<div class="c-top">' +
            '<span class="p-badge ' +
            pc +
            '">' +
            PLAB[t.priority] +
            "</span>" +
            '<div class="c-acts">' +
            '<button class="btn-ic btn-edit" data-id="' +
            t.id +
            '" title="Modifier">✏️</button>' +
            '<button class="btn-ic btn-rm"   data-id="' +
            t.id +
            '" title="Supprimer">🗑️</button>' +
            "</div>" +
            "</div>" +
            '<div class="c-title">' +
            esc(t.title) +
            "</div>" +
            desc +
            '<div class="c-foot">' +
            '<span class="c-date">📅 ' +
            fmtDate(t.createdAt) +
            "</span>" +
            '<div class="c-moves">' +
            moves +
            "</div>" +
            "</div>" +
            "</div>"
        );
    }

    /* LIAISON DES ÉVÉNEMENTS SUR LES CARTES */
    function bindCards() {
        $(".btn-edit")
            .off("click")
            .on("click", function () {
                openModal($(this).data("id"));
            });
        $(".btn-rm")
            .off("click")
            .on("click", function () {
                askDel($(this).data("id"));
            });
        $(".to-todo")
            .off("click")
            .on("click", function () {
                move($(this).data("id"), "todo");
            });
        $(".to-prog")
            .off("click")
            .on("click", function () {
                move($(this).data("id"), "inprogress");
            });
        $(".to-done")
            .off("click")
            .on("click", function () {
                move($(this).data("id"), "done");
            });
    }

    /* OPÉRATIONS SUR LES TÂCHES*/
    /* Déplacer vers un nouveau statut */
    function move(id, ns) {
        var t = find(id);
        if (!t) return;
        t.status = ns;
        saveData();
        render();
        toast("Déplacée → " + SLAB[ns], "inf");
    }

    /* Supprimer une tâche */
    function remove(id) {
        tasks = tasks.filter(function (t) {
            return t.id !== id;
        });
        saveData();
        render();
        toast("Tâche supprimée.", "err");
    }

    /* MODALE AJOUT / MODIFICATION*/
    function openModal(id) {
        editId = id || null;
        $("#errTitle").hide();
        $("#formTitle").removeClass("is-inv");

        if (editId) {
            var t = find(editId);
            if (!t) return;
            $("#modalTitle").text("Modifier la Tâche");
            $("#formTitle").val(t.title);
            $("#formDesc").val(t.description);
            $("#formPriority").val(t.priority);
            $("#formStatus").val(t.status);
        } else {
            $("#modalTitle").text("Nouvelle Tâche");
            $("#formTitle").val("");
            $("#formDesc").val("");
            $("#formPriority").val("medium");
            $("#formStatus").val("todo");
        }

        $("#taskModal").fadeIn(160);
        setTimeout(function () {
            $("#formTitle").focus();
        }, 180);
    }

    function closeModal() {
        $("#taskModal").fadeOut(140);
        editId = null;
    }

    /*SAUVEGARDE DEPUIS LA MODALE (avec validation) */
    function doSave() {
        var title = $("#formTitle").val().trim();

        /* Validation : titre obligatoire */
        if (!title) {
            $("#formTitle").addClass("is-inv").focus();
            $("#errTitle").show();
            return;
        }
        $("#formTitle").removeClass("is-inv");
        $("#errTitle").hide();

        var data = {
            title: title,
            description: $("#formDesc").val().trim(),
            priority: $("#formPriority").val(),
            status: $("#formStatus").val(),
        };

        if (editId) {
            /* Mise à jour d'une tâche existante */
            $.extend(find(editId), data);
            toast("Tâche modifiée !", "ok");
        } else {
            /* Création d'une nouvelle tâche */
            tasks.push(
                $.extend({ id: uid(), createdAt: new Date().toISOString() }, data),
            );
            toast("Tâche créée !", "ok");
        }

        saveData();
        closeModal();
        render();
    }

    /*CONFIRMATION DE SUPPRESSION*/
    function askDel(id) {
        delId = id;
        $("#confirmModal").fadeIn(160);
    }
    function closeDel() {
        delId = null;
        $("#confirmModal").fadeOut(140);
    }

    /*NOTIFICATION TOAST*/
    function toast(msg, type) {
        var cls = { ok: "t-ok", err: "t-err", inf: "t-inf" }[type] || "t-ok";
        var $t = $('<div class="toast ' + cls + '">' + esc(msg) + "</div>");
        $("body").append($t);
        setTimeout(function () {
            $t.addClass("show");
        }, 10);
        setTimeout(function () {
            $t.removeClass("show");
            setTimeout(function () {
                $t.remove();
            }, 320);
        }, 2600);
    }

    /* ÉVÉNEMENTS GLOBAUX */

    /* Nouvelle tâche */
    $("#btnNew").on("click", function () {
        openModal(null);
    });

    /* Fermer la modale tâche */
    $("#closeModal, #cancelModal").on("click", closeModal);

    /* Enregistrer la tâche */
    $("#saveTask").on("click", doSave);

    /* Raccourci clavier : Entrée = sauvegarder, Échap = fermer */
    $("#formTitle")
        .on("keydown", function (e) {
            if (e.key === "Enter") doSave();
        })
        .on("input", function () {
            if ($(this).val().trim()) {
                $(this).removeClass("is-inv");
                $("#errTitle").hide();
            }
        });

    /* Clic sur l'overlay = fermer */
    $("#taskModal").on("click", function (e) {
        if ($(e.target).is("#taskModal")) closeModal();
    });
    $("#confirmModal").on("click", function (e) {
        if ($(e.target).is("#confirmModal")) closeDel();
    });

    /* Suppression confirmée */
    $("#confirmDel").on("click", function () {
        if (delId) {
            remove(delId);
            closeDel();
        }
    });
    $("#cancelDel").on("click", closeDel);

    /* Filtres dynamiques */
    $("#filterStatus").on("change", function () {
        stFilter = $(this).val();
        render();
    });
    $("#filterPriority").on("change", function () {
        prFilter = $(this).val();
        render();
    });

    /* Touche Échap = fermer toutes les modales */
    $(document).on("keydown", function (e) {
        if (e.key === "Escape") {
            closeModal();
            closeDel();
        }
    });

    /* INITIALISATION */
    loadData();
    render();
});
