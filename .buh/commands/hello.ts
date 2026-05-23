import {
    Buh,
    Command,
    Help,
    Required,
    OptionString,
    OptionBoolean,
    Param,
} from '../../src/index.js';

function capitalizeFirst(v: string): string {
    return v[0].toUpperCase() + v.slice(1);
}

@Help('Say hello to someone', {
    example: 'buh hello --message=hello Artem Kurbatov',
})
export default class Hello extends Buh {
    constructor(
        @Required
        @Help('Message type')
        @OptionString('message', {
            short: 'm',
            choices: ['hello', 'bye'],
            transform: capitalizeFirst,
        })
        private message: string,

        @Help('Greet loudly')
        @OptionBoolean('loud')
        private loud = false,

        @Help('Message appeal', { example: 'mr.' })
        @OptionString('appeal', {
            short: 'a',
        })
        private appeal: string,

        @Required
        @Help('Message recipient first name', { example: 'john' })
        @Param('firstName', {
            transform: capitalizeFirst,
        })
        private firstName?: string,

        @Help('Message recipient last name')
        @Param('lastName', {
            transform: capitalizeFirst,
        })
        private lastName: string = '',
    ) {
        super();
    }

    async run() {
        const greeting = [
            this.message,
            this.appeal,
            this.firstName,
            this.lastName,
        ]
            .filter(Boolean)
            .join(' ');
        const cmd = new Command('echo');
        cmd.param(this.loud ? greeting.toUpperCase() : greeting);
        await this.sh(cmd);
    }
}
