import "https://deno.land/x/xhr@0.1.0/mod.ts";
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
};

serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: corsHeaders });
  }

  try {
    const { url } = await req.json();
    console.log('Scraping URL:', url);

    if (!url) {
      throw new Error('URL is required');
    }

    // Fetch the webpage
    const response = await fetch(url, {
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/91.0.4472.124 Safari/537.36'
      }
    });

    if (!response.ok) {
      throw new Error(`Failed to fetch URL: ${response.statusText}`);
    }

    const html = await response.text();
    
    // Extract Open Graph meta tags using regex
    const extractMetaTag = (property: string): string | null => {
      const patterns = [
        new RegExp(`<meta\\s+property=["']${property}["']\\s+content=["']([^"']+)["']`, 'i'),
        new RegExp(`<meta\\s+content=["']([^"']+)["']\\s+property=["']${property}["']`, 'i'),
        new RegExp(`<meta\\s+name=["']${property}["']\\s+content=["']([^"']+)["']`, 'i'),
      ];
      
      for (const pattern of patterns) {
        const match = html.match(pattern);
        if (match && match[1]) {
          return match[1];
        }
      }
      return null;
    };

    // Extract title
    let titulo = extractMetaTag('og:title') || extractMetaTag('twitter:title');
    if (!titulo) {
      const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
      titulo = titleMatch ? titleMatch[1] : 'Produto sem título';
    }

    // Extract image
    const imagem_url = extractMetaTag('og:image') || extractMetaTag('twitter:image');

    // Extract price (various formats)
    let preco = extractMetaTag('og:price:amount') || extractMetaTag('product:price:amount');
    if (!preco) {
      const pricePatterns = [
        /R\$\s*[\d.,]+/i,
        /BRL\s*[\d.,]+/i,
        /[\d.,]+\s*reais/i,
      ];
      
      for (const pattern of pricePatterns) {
        const priceMatch = html.match(pattern);
        if (priceMatch) {
          preco = priceMatch[0];
          break;
        }
      }
    }

    // Extract domain (loja)
    const urlObj = new URL(url);
    const loja = urlObj.hostname.replace('www.', '');

    const result = {
      titulo: titulo.trim(),
      imagem_url,
      preco,
      loja,
      url_produto: url
    };

    console.log('Scraping result:', result);

    return new Response(JSON.stringify(result), {
      headers: { ...corsHeaders, 'Content-Type': 'application/json' },
    });
  } catch (error) {
    console.error('Error in scrape-product function:', error);
    const errorMessage = error instanceof Error ? error.message : 'Failed to scrape product';
    return new Response(
      JSON.stringify({ error: errorMessage }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});