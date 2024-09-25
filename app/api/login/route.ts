import { NextResponse } from 'next/server';

export async function POST(request: Request) {
	try {
		const { usuario, senha } = await request.json();

		if ((usuario === 'admin@stacksystem.com') && (senha === 'admin@0609')) {
			return NextResponse.json({ usuario: 'admin@stacksystem.com', logado: true }, { status: 200 });
		}

		return NextResponse.json({ success: false }, { status: 401 });
	} catch (error) {
		console.error(error);
		return NextResponse.json(
			{ error: 'Erro ao realizar login.' },
			{ status: 500 },
		);
	}
}
