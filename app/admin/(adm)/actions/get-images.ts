export async function fetchImageAsFile(imagePath: string, fileName: string): Promise<File> {
	// 1. Buscar a imagem
	const response = await fetch(imagePath);
  
	if (!response.ok) {
		throw new Error('Erro ao buscar a imagem');
	}

	// 2. Converter a resposta em um Blob
	const blob = await response.blob();

	// 3. Criar um objeto File
	// O nome e o tipo do arquivo são opcionais, mas recomendados
	const file = new File([blob], fileName, { type: blob.type });
  
	return file;
}