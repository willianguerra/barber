import axios from 'axios';

export async function deleteImage(imagePath: string): Promise<void> {
	const response = await axios.delete('/api/delete_image?', {
		data: { imagePath },
	});
	if (!response) {
		throw new Error('Erro ao deletar a imagem');
	}

	console.log('Imagem deletada com sucesso');
}
