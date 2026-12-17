import { ColorModeScript } from '@chakra-ui/react'
import NextDocument, {
  Html,
  Head,
  Main,
  NextScript,
  type DocumentContext,
  type DocumentInitialProps
} from 'next/document'
import theme from '@/lib/theme'

interface DocumentProps extends DocumentInitialProps {
  nonce?: string
}

export default class Document extends NextDocument<DocumentProps> {
  // The nonce comes from middleware.ts, which sets it for the page's CSP.
  static async getInitialProps(ctx: DocumentContext): Promise<DocumentProps> {
    const initialProps = await NextDocument.getInitialProps(ctx)
    const header = ctx.req?.headers['x-nonce']
    const nonce = Array.isArray(header) ? header[0] : header
    return { ...initialProps, nonce }
  }

  render() {
    const { nonce } = this.props
    return (
      <Html lang="en">
        <Head nonce={nonce} />
        <body>
          <ColorModeScript
            initialColorMode={theme.config.initialColorMode}
            nonce={nonce}
          />
          <Main />
          <NextScript nonce={nonce} />
        </body>
      </Html>
    )
  }
}
