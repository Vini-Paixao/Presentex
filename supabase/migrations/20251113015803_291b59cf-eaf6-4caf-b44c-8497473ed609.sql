-- Create presents table
CREATE TABLE public.presentes (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  url_produto TEXT NOT NULL,
  titulo TEXT NOT NULL,
  imagem_url TEXT,
  preco TEXT,
  loja TEXT,
  foi_comprado BOOLEAN NOT NULL DEFAULT false,
  notas TEXT,
  lista_id UUID NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Create lists table (for the shareable URL feature)
CREATE TABLE public.listas (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  titulo TEXT NOT NULL DEFAULT 'Nossa Lista de Presentes',
  url_secreta TEXT NOT NULL UNIQUE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

-- Enable RLS
ALTER TABLE public.presentes ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.listas ENABLE ROW LEVEL SECURITY;

-- Create policies for public access (since it's accessed via secret URL)
CREATE POLICY "Anyone can view presentes"
ON public.presentes
FOR SELECT
USING (true);

CREATE POLICY "Anyone can insert presentes"
ON public.presentes
FOR INSERT
WITH CHECK (true);

CREATE POLICY "Anyone can update presentes"
ON public.presentes
FOR UPDATE
USING (true);

CREATE POLICY "Anyone can delete presentes"
ON public.presentes
FOR DELETE
USING (true);

CREATE POLICY "Anyone can view listas"
ON public.listas
FOR SELECT
USING (true);

CREATE POLICY "Anyone can insert listas"
ON public.listas
FOR INSERT
WITH CHECK (true);

-- Create function to update timestamps
CREATE OR REPLACE FUNCTION public.update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SET search_path = public;

-- Create trigger for automatic timestamp updates
CREATE TRIGGER update_presentes_updated_at
BEFORE UPDATE ON public.presentes
FOR EACH ROW
EXECUTE FUNCTION public.update_updated_at_column();

-- Create index for better performance
CREATE INDEX idx_presentes_lista_id ON public.presentes(lista_id);
CREATE INDEX idx_listas_url_secreta ON public.listas(url_secreta);

-- Insert a default list with a secret URL
INSERT INTO public.listas (url_secreta, titulo)
VALUES ('nossa-lista-especial', 'Nossa Lista de Presentes');