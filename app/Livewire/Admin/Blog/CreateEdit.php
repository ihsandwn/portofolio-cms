<?php

namespace App\Livewire\Admin\Blog;

use App\Models\BlogPost;
use Illuminate\Http\UploadedFile;
use Illuminate\Validation\Rule;
use Livewire\Component;
use Livewire\WithFileUploads;

class CreateEdit extends Component
{
    use WithFileUploads;

    public $post;
    public $title = '';
    public $slug = '';
    public $excerpt = '';
    public $category_id;
    public $published_at;
    public $content_blocks = [];
    public $seo_meta = [
        'title' => '',
        'description' => '',
        'keywords' => '',
        'og_image' => '',
    ];

    public function mount($id = null)
    {
        if ($id) {
            $this->post = BlogPost::findOrFail($id);
            $this->title = (string) $this->post->title;
            $this->slug = $this->post->slug;
            $this->excerpt = (string) $this->post->excerpt;
            $this->category_id = $this->post->category_id;
            $this->published_at = $this->post->published_at?->format('Y-m-d\TH:i');
            
            // Handle Localized Content Blocks
            $rawBlocks = $this->post->content_blocks ?? [];
            $locale = app()->getLocale();
            
            if (isset($rawBlocks['en']) || isset($rawBlocks['id'])) {
                // It's localized
                $this->content_blocks = $rawBlocks[$locale] ?? $rawBlocks['en'] ?? [];
            } else {
                // It's flat/legacy
                $this->content_blocks = $rawBlocks;
            }

            $this->seo_meta = array_merge([
                'title' => '', 'description' => '', 'keywords' => '', 'og_image' => ''
            ], $this->post->seo_meta ?? []);
        }
    }

    public function addBlock(string $type): void
    {
        abort_unless(in_array($type, ['text', 'gallery', 'video', 'pdf'], true), 422);
        $this->content_blocks[] = $type === 'text' ? ['type' => 'text', 'data' => ''] : ['type' => $type];
    }

    public function removeBlock(int $index): void
    {
        if (isset($this->content_blocks[$index])) {
            array_splice($this->content_blocks, $index, 1);
        }
    }

    public function moveBlockUp(int $index): void
    {
        if (isset($this->content_blocks[$index], $this->content_blocks[$index - 1])) {
            [$this->content_blocks[$index - 1], $this->content_blocks[$index]] =
                [$this->content_blocks[$index], $this->content_blocks[$index - 1]];
        }
    }

    public function moveBlockDown(int $index): void
    {
        $this->moveBlockUp($index + 1);
    }

    public function save()
    {
        abort_unless(auth()->user()?->hasRole('super-admin'), 403);
        $saved = collect($this->post?->blocks);
        $images = $saved->pluck('images')->flatten()->filter();
        $files = $saved->pluck('file')->filter();
        $this->validate([
            'title' => 'required|string',
            'slug' => 'required|unique:blog_posts,slug,' . ($this->post->id ?? 'NULL'),
            'content_blocks' => 'array',
            'content_blocks.*.type' => 'required|in:text,gallery,image,video,pdf',
            'content_blocks.*.images' => 'nullable|array',
            'content_blocks.*.images.*' => Rule::forEach(fn ($image) => is_string($image)
                ? [Rule::in($images)]
                : ['image', 'max:12288']),
            'content_blocks.*.file' => Rule::forEach(fn ($file) => is_string($file)
                ? [Rule::in($files)]
                : ['nullable', 'file', 'mimes:pdf', 'max:12288']),
        ]);

        // Process file uploads in content blocks
        $processedBlocks = [];
        foreach ($this->content_blocks as $block) {
            $newBlock = $block;

            // Handle Gallery
            if (in_array($block['type'], ['gallery', 'image'], true) && isset($block['images'])) {
                $imagePaths = [];
                foreach ($block['images'] as $img) {
                    if ($img instanceof UploadedFile) {
                        $imagePaths[] = $img->store('blog-gallery', 'public');
                    } else {
                        $imagePaths[] = $img;
                    }
                }
                $newBlock['images'] = $imagePaths;
            }

            // Handle PDF
            if ($block['type'] === 'pdf' && isset($block['file'])) {
                if ($block['file'] instanceof UploadedFile) {
                    $newBlock['file'] = $block['file']->store('blog-ebooks', 'public');
                }
            }

            $processedBlocks[] = $newBlock;
        }

        $locale = app()->getLocale();

        // MERGE LOGIC: Retrieve raw JSON, decode, update current locale, re-save
        // Note: $this->post might be null on create, so handle that.
        
        $titleData = [];
        $excerptData = [];
        $blocksData = [];

        if ($this->post) {
            // Fetch raw attributes to avoid Cast interference
            $rawAttributes = $this->post->getAttributes();
            
            $titleData = json_decode($rawAttributes['title'] ?? '{}', true);
            if (!is_array($titleData)) $titleData = ['en' => $rawAttributes['title']]; // Handle legacy string

            $excerptData = json_decode($rawAttributes['excerpt'] ?? '{}', true);
            // Excerpt might be null
            if (!is_array($excerptData)) $excerptData = $rawAttributes['excerpt'] ? ['en' => $rawAttributes['excerpt']] : [];

            $blocksData = $this->post->content_blocks ?? [];
            // If blocks are flat, convert to localized structure
            if (!empty($blocksData) && !isset($blocksData['en']) && !isset($blocksData['id'])) {
                $blocksData = ['en' => $blocksData];
            }
        }

        // Update current locale
        $titleData[$locale] = $this->title;
        $excerptData[$locale] = $this->excerpt;
        $blocksData[$locale] = $processedBlocks;

        $data = [
            'title' => $titleData,
            'slug' => $this->slug,
            'excerpt' => $excerptData,
            'content_blocks' => $blocksData,
            'seo_meta' => $this->seo_meta,
            'published_at' => $this->published_at ? \Carbon\Carbon::parse($this->published_at) : null,
            'category_id' => $this->category_id,
        ];

        if (!$this->post) {
            $data['author_id'] = auth()->id();
            $this->post = BlogPost::create($data);
        } else {
            $this->post->update($data);
        }

        $this->content_blocks = $processedBlocks;
        session()->flash('message', 'Post saved successfully.');
        // return redirect()->route('admin.blog.index'); 
    }

    public function render()
    {
        return view('livewire.admin.blog.create-edit')
            ->layout('components.layouts.admin', ['title' => $this->post ? 'Edit Post' : 'Create Post']);
    }

    public function removeImage($blockIndex, $imageIndex)
    {
        if (isset($this->content_blocks[$blockIndex]['images'][$imageIndex])) {
            unset($this->content_blocks[$blockIndex]['images'][$imageIndex]);
            // Re-index array to prevent issues
            $this->content_blocks[$blockIndex]['images'] = array_values($this->content_blocks[$blockIndex]['images']);
        }
    }
}
