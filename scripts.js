const ARTICLES_FILE = "articles.json";

let articles = [];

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

function renderArticles(category = null) {
	const container = document.getElementById("articles");
	const filtered = category ? articles.filter(article => article.category == category) : articles;
	container.innerHTML = filtered.map(article => `
	<article class="article">
		<span class="article-number">-</span>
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

