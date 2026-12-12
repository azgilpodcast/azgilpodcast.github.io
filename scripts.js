const ARTICLES_FILE = "articles.json";
const ARTICLES_PER_PAGE = 5;


let articles = [];
let filtered = articles;

async function getArticles() {
	const response = await fetch(ARTICLES_FILE);
	if (!response.ok) {
		throw new Error("can't load articles");
	}
	return response.json();
}

function loadCategories() {
	const container = document.querySelector("#categories>div");
	const categories = [...new Set(articles.map(article => article.category))]
	container.innerHTML += categories.map(category => `
	<a onclick="renderArticles('${category}')">${category}</a>
		`).join("");
}

function paginateArticles(page = 1) {
    const totalPages = Math.ceil(
        filtered.length / ARTICLES_PER_PAGE
    );

    page = Math.max(1, Math.min(page, totalPages || 1));

    const start = (page - 1) * ARTICLES_PER_PAGE;

    return {
        articles: filtered.slice(start, start + ARTICLES_PER_PAGE),
        currentPage: page,
        totalPages
    };
}

function renderArticles(category = null, page = 1) {
	const container = document.getElementById("articles");
	filtered = category ? articles.filter(article => article.category == category) : articles;
	const pagination = document.getElementById("pagination");
	const result = paginateArticles(page);
	container.innerHTML = result.articles.map(article => `
	<article class="article">
		<span class="article-number">•</span>
                <div>
		    <span class="article-category">${article.category}</span>
		    <h3><a href="article.html?path=${encodeURIComponent(article.path)}">${article.title}</a></h3>
		    <p>
		    ${article.desc}
		    </p>
                </div>
		<span class="article-date">${article.date}</span>
        </article>

		`).join("");
	const label = document.getElementById("catLabel");
	label.innerText = category ? `همه‌ی نوشته‌های ${category}` : 'همه‌ی نوشته‌ها';
	
	pagination.replaceChildren();
	const current = result.currentPage;
    const total = result.totalPages;

    function addButton(label, target, disabled = false) {
        const button = document.createElement("button");

        button.textContent = label;
        button.disabled = disabled;

        button.addEventListener("click", () => {
            renderArticles(category, target);
        });

        pagination.appendChild(button);
    }

    function addDots() {
        const dots = document.createElement("span");
        dots.textContent = "...";
        pagination.appendChild(dots);
    }

    // Previous
    addButton("قبلی →", current - 1, current === 1);

    // Page numbers
    const pages = new Set([1, total]);

    for (let i = current - 1; i <= current + 1; i++) {
        if (i > 0 && i <= total) {
            pages.add(i);
        }
    }

    const sortedPages = [...pages].sort((a, b) => a - b);

    let previous = 0;

    sortedPages.forEach(number => {
        if (number - previous > 1) {
            addDots();
        }

        addButton(number, number, number === current);
        previous = number;
    });

    // Next
    addButton("← بعدی", current + 1, current === total);
}






function renderPage(page = 1) {
    const container = document.getElementById("articles");
    const pagination = document.getElementById("pagination");

    const result = paginateArticles(page);

    pagination.replaceChildren();
    filtered = result.articles;
    renderArticles();

    for (let i = 1; i <= result.totalPages; i++) {
        const button = document.createElement("button");

        button.textContent = i;
        button.disabled = i === result.currentPage;

        button.addEventListener("click", () => {
            renderPage(i);
        });

        pagination.appendChild(button);
    }
}


async function loadArticles() {
	try {
		articles = await getArticles();
		loadCategories();
		renderArticles();
	} catch (error) {
		console.log(error);
	}
}
