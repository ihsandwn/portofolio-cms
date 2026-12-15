<?php

namespace Tests\Feature;

use App\Livewire\Admin\Blog\CreateEdit;
use App\Livewire\Admin\Blog\Index;
use App\Livewire\Public\Blog\Show;
use App\Models\BlogPost;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Livewire\Livewire;
use Tests\TestCase;
use Spatie\Permission\Models\Role;

class BlogModuleTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_create_blog_post_with_blocks()
    {
        $admin = User::factory()->create();
        
        // Ensure role exists as per Spatie permission
        if (!Role::where('name', 'super-admin')->exists()) {
             Role::create(['name' => 'super-admin', 'guard_name' => 'web']);
        }
        $admin->assignRole('super-admin');

        Livewire::actingAs($admin)
            ->test(CreateEdit::class)
            ->set('title', 'Test Blog Post') // Triggers slug update via updatedTitle usually, or manual
            ->set('slug', 'test-blog-post')
            ->call('addBlock', 'text')
            ->set('content_blocks.0.data', '<p>Hello World</p>')
            ->call('save')
            ->assertHasNoErrors();

        $this->assertDatabaseHas('blog_posts', [
            'slug' => 'test-blog-post',
        ]);
        
        $post = \App\Models\BlogPost::where('slug', 'test-blog-post')->first();
        $this->assertEquals('Test Blog Post', (string)$post->title);
        
        $post = BlogPost::where('slug', 'test-blog-post')->first();
        $this->assertCount(1, $post->blocks);
        $this->assertEquals('text', $post->blocks[0]['type']);
    }

    public function test_blog_uploads_are_validated_before_storage_and_survive_edits(): void
    {
        Storage::fake('public');
        $admin = User::factory()->create();
        $admin->assignRole(Role::findOrCreate('super-admin'));
        $editor = Livewire::actingAs($admin)->test(CreateEdit::class)
            ->set('title', 'Resources')->set('slug', 'resources')
            ->call('addBlock', 'gallery')->call('addBlock', 'pdf');
        $editor->set('content_blocks.0.images', [UploadedFile::fake()->create('notes.txt', 1, 'text/plain')])
            ->set('content_blocks.1.file', UploadedFile::fake()->create('photo.jpg', 1, 'image/jpeg'))
            ->call('save')->assertHasErrors(['content_blocks.0.images.0', 'content_blocks.1.file']);
        $this->assertSame([], Storage::disk('public')->allFiles());
        $editor->call('removeImage', 0, 0)
            ->set('content_blocks.0.images', [UploadedFile::fake()->image('cover.png')])
            ->set('content_blocks.1.file', UploadedFile::fake()->create('guide.pdf', 5, 'application/pdf'))
            ->call('save')->assertHasNoErrors();
        $blocks = BlogPost::sole()->blocks;
        Storage::disk('public')->assertExists([$blocks[0]['images'][0], $blocks[1]['file']]);
        $editor->call('save')->assertHasNoErrors();
        $this->assertSame($blocks, BlogPost::sole()->blocks);
        $editor->call('moveBlockDown', 0)->assertSet('content_blocks.0.type', 'pdf')
            ->call('moveBlockUp', 1)->call('removeBlock', 0)
            ->set('content_blocks.0.file', 'different.pdf')
            ->call('save')->assertHasErrors('content_blocks.0.file');
        $this->assertSame($blocks, BlogPost::sole()->blocks);
        $this->assertCount(2, Storage::disk('public')->allFiles());
    }

    public function test_public_can_view_blog_post()
    {
        $user = User::factory()->create();
        $post = BlogPost::factory()->create([
            'title' => 'Public Post',
            'slug' => 'public-post',
            'content_blocks' => [
                ['type' => 'text', 'data' => 'Welcome Content'],
            ],
            'published_at' => now(),
            'author_id' => $user->id,
        ]);

        $response = $this->get(route('blog.show', 'public-post'));
        $response->assertStatus(200);
        $response->assertSee('Public Post');
        $response->assertSee('Welcome Content');
        $response->assertSee('Home');
        $response->assertSee('Blog');
        $response->assertSee(route('blog.index'));
    }

    public function test_public_can_view_mixed_content()
    {
        $user = User::factory()->create();
        $post = BlogPost::factory()->create([
            'title' => 'Mixed Post',
            'slug' => 'mixed-post',
            'content_blocks' => [
                ['type' => 'text', 'data' => 'Text Content'],
                ['type' => 'video', 'url' => 'https://youtube.com/watch?v=12345'],
                ['type' => 'pdf', 'file' => 'test.pdf', 'title' => 'Test PDF'],
            ],
            'published_at' => now(),
            'author_id' => $user->id,
        ]);

        $response = $this->get(route('blog.show', 'mixed-post'));
        $response->assertStatus(200);
        $response->assertSee('Text Content');
        // Check for video iframe
        $response->assertSee('iframe');
        $response->assertSee('youtube.com/embed/12345');
        // Check for PDF
        $response->assertSee('test.pdf');
    }

    public function test_admin_can_view_blog_index()
    {
        $admin = User::factory()->create();
        
        // Ensure role exists as per Spatie permission
        if (!Role::where('name', 'super-admin')->exists()) {
             Role::create(['name' => 'super-admin', 'guard_name' => 'web']);
        }
        $admin->assignRole('super-admin');

        BlogPost::factory()->create(['title' => 'Index Test Post']);

        Livewire::actingAs($admin)
            ->test(Index::class) 
            ->assertStatus(200)
            ->assertSee('Index Test Post');
    }

    public function test_public_can_view_blog_index()
    {
        BlogPost::factory()->create(['title' => 'Public Index Post', 'published_at' => now()]);

        $response = $this->get(route('blog.index'));
        $response->assertStatus(200);
        $response->assertSee('Public Index Post');
    }
}
