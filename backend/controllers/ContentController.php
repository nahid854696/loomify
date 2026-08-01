<?php
/** Public editorial content loaded by the homepage. */

class ContentController
{
    public static function home(): void
    {
        $db = Database::getInstance();
        $posts = $db->query(
            'SELECT id, title, excerpt, image, DATE_FORMAT(published_at, "%b %e, %Y") AS date, author
             FROM blog_posts WHERE status = "published" ORDER BY published_at DESC LIMIT 6'
        )->fetchAll();
        $testimonials = $db->query(
            'SELECT id, name, role, text, rating FROM testimonials WHERE status = "active" ORDER BY sort_order, id LIMIT 6'
        )->fetchAll();
        $gallery = $db->query(
            'SELECT id, image_url, link_url FROM instagram_gallery WHERE status = "active" ORDER BY sort_order, id LIMIT 12'
        )->fetchAll();

        foreach ($testimonials as &$testimonial) {
            $testimonial['rating'] = (int)$testimonial['rating'];
        }

        Response::success([
            'blog_posts' => $posts,
            'testimonials' => $testimonials,
            'gallery' => $gallery,
        ]);
    }
}
