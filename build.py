
from pathlib import Path
from collections import defaultdict
from datetime import date
import re
import shutil
import unicodedata

import markdown
import yaml
from jinja2 import Environment, FileSystemLoader, select_autoescape



ARTICLES_DIR = Path("articles")
TEMPLATES_DIR = Path("templates")
STATIC_DIR = Path("static")
OUTPUT_DIR = Path("docs")

SITE_NAME = "پادکست ازگیل"
SITE_URL = "https://azgilpodcast.ir"
BASE_URL = ""



env = Environment(
    loader=FileSystemLoader(TEMPLATES_DIR),
    autoescape=select_autoescape(["html", "xml"])
)


def slugify(value):
    value = unicodedata.normalize("NFKC", str(value)).strip().lower()
    value = re.sub(r"[^\w\s-]", "", value, flags=re.UNICODE)
    return re.sub(r"[-\s]+", "-", value).strip("-")


def read_article(path):
    content = path.read_text(encoding="utf-8")

    if not content.startswith("---"):
        raise ValueError(f"Missing front matter: {path}")

    parts = content.split("---", 2)

    if len(parts) != 3:
        raise ValueError(f"Invalid front matter: {path}")

    metadata = yaml.safe_load(parts[1]) or {}
    body = parts[2].strip()

    if not metadata.get("title"):
        raise ValueError(f"Article has no title: {path}")

    metadata["date"] = metadata.get("date", date.today())
    metadata["description"] = metadata.get("description", "")

    return metadata, body


def convert_markdown(content):
    return markdown.markdown(
        content,
        extensions=[
            "fenced_code",
            "tables",
            "toc",
            "sane_lists"
        ],
        output_format="html5"
    )


def render_template(template_name, output_path, **context):
    template = env.get_template(template_name)

    html = template.render(
        site_name=SITE_NAME,
        base_url=BASE_URL.rstrip("/"),
        site_url=SITE_URL.rstrip("/"),
        **context
    )

    output_path.parent.mkdir(parents=True, exist_ok=True)
    output_path.write_text(html, encoding="utf-8")


def build():
    print("Building blog...")

    if OUTPUT_DIR.exists():
        shutil.rmtree(OUTPUT_DIR)

    OUTPUT_DIR.mkdir(parents=True)

    articles = []
    categories = defaultdict(list)


    for path in sorted(ARTICLES_DIR.rglob("*.md")):

        metadata, body = read_article(path)

        category = path.parent.name
        category_slug = slugify(category)
        article_slug = slugify(path.stem)

        article = {
            "title": metadata["title"],
            "date": metadata["date"],
            "description": metadata["description"],
            "category": category,
            "category_slug": category_slug,
            "slug": article_slug,
            "url": f"/{category_slug}/{article_slug}/",
            "content": convert_markdown(body),
            "source": path
        }

        articles.append(article)
        categories[category_slug].append(article)


    articles.sort(key=lambda a: str(a["date"]), reverse=True)

    for category_articles in categories.values():
        category_articles.sort(
            key=lambda a: str(a["date"]),
            reverse=True
        )

    # Generate article pages
    for article in articles:
        output_path = (
            OUTPUT_DIR
            / article["category_slug"]
            / article["slug"]
            / "index.html"
        )

        render_template(
            "article.html",
            output_path,
            article=article
        )

        print(f"Article: {article['title']}")


    category_list = []

    for category_slug, category_articles in categories.items():
        category = category_articles[0]["category"]

        category_list.append({
            "name": category,
            "slug": category_slug,
            "url": f"/{category_slug}/",
            "articles": category_articles
        })

        render_template(
            "category.html",
            OUTPUT_DIR / category_slug / "index.html",
            category=category,
            category_slug=category_slug,
            articles=category_articles
        )


    render_template(
        "homepage.html",
        OUTPUT_DIR / "index.html",
        articles=articles,
        categories=category_list
    )


    if STATIC_DIR.exists():
        shutil.copytree(
            STATIC_DIR,
            OUTPUT_DIR / "static",
            dirs_exist_ok=True
        )


    sitemap_urls = [
        f"{SITE_URL}/"
    ]

    for article in articles:
        sitemap_urls.append(
            f"{SITE_URL}{article['url']}"
        )

    for category in category_list:
        sitemap_urls.append(
            f"{SITE_URL}{category['url']}"
        )

    sitemap = env.get_template("sitemap.xml").render(
        urls=sitemap_urls
    )

    (OUTPUT_DIR / "sitemap.xml").write_text(
        sitemap,
        encoding="utf-8"
    )

    print(f"\nBuild complete! {len(articles)} articles generated.")


if __name__ == "__main__":
    build()

